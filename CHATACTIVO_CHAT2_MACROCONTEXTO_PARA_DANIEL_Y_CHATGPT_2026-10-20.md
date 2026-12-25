# CHATACTIVO / CHAT2 — Macrodocumento de recuperación de contexto para Daniel y ChatGPT

**Propósito:** permitir que una ventana nueva de ChatGPT retome el trabajo de CHATACTIVO 2 con la misma intención de producto, los avances reales, los límites y las dependencias que tenía el frente CHAT2. Este documento reúne una síntesis actualizada y copias documentales completas; no requiere reconstruir el proyecto a partir de nombres de pestañas o de recuerdos supuestos.

**Aclaración directa de Daniel durante esta recuperación:** «nueva carpeta» se refería al **entorno de integración preparado para recibir la carpeta/diseño de Magic Patterns y entregárselo a Lovable**. No se refiere a otro repositorio, otra carpeta de producto ni a una marca nueva. **No hay nombres nuevos aprobados.** El cambio tratado es el rediseño de presentación y experiencia de Chatactivo sobre la funcionalidad existente.

**Encargo de esta sesión:** documentación y recuperación de contexto. Se revisaron archivos locales y evidencias existentes. No se ejecutaron los runners de CH-01, migraciones, freeze, restore, rollback, consultas remotas, instalaciones, pruebas de producto, build, commits, push o deploy para escribir este macrodocumento. Las pruebas y accesos remotos que aparecen en informes incorporados pertenecen a sus fases originales y se atribuyen como tales.

## 1. Respuesta inmediata: qué estamos haciendo y en qué punto estamos

Queremos incorporar el diseño aprobado de Magic Patterns a Chatactivo mediante Lovable, **reutilizando la lógica real y evitando que la generación de frontend sustituya o duplique la aplicación**. La aplicación actual ya tiene autenticación, salas, privados, perfiles, OPIN, Baúl, presencia, notificaciones, media y moderación, con diferencias de madurez y con una transición de Firebase a Supabase que todavía tiene dependencias.

No basta con copiar el ZIP sobre `src`. Primero se comparó el prototipo con la aplicación real y se documentaron las diferencias. Después se construyó una capa aislada con contratos, modelos de vista, callbacks, capabilities y controladores. Se añadieron bindings a módulos reales y se certificó su carga en un runtime aislado. En esa certificación apareció y se corrigió D01, un error de interpretación de readiness de autenticación en el bridge CHAT2.

**Estado resumido al revisar la evidencia local del 20 de octubre de 2026:**

| Parte | Qué tenemos | Qué sigue pendiente |
| --- | --- | --- |
| Magic Patterns | ZIP visual aprobado, auditado y con huella verificada | Adaptar su presentación al contrato de la app; sus mocks no sirven de backend |
| Auditoría de integración | Rutas, componentes, datos, 174 interacciones, bloqueos, límites y aceptación | Revalidar sólo las partes afectadas por cambios posteriores |
| Capa de contrato CHAT2 | Contrato público 1.0.0, 19 adapters catalogados, 101 callbacks, 20 view models y controladores de lectura | Completar contratos de negocio bloqueados con sus responsables |
| Kit de host | Factoría, loader de servicios reales y bridges auth/tema/PWA | Montarlo en contenedores de la app con getters y lifecycle reales |
| D01 y runtime | D01 corregido en el bridge; certificación aislada PASS documentada | Pruebas de UI montada, sesiones remotas y backend destino no cubiertas por ese PASS |
| Lovable | Handoff técnico, formas públicas, callbacks, flags y restricciones preparados | Construcción de la presentación y posterior integración por vertical |
| CH-01 / Supabase | Ensayo local y preflight remoto de lectura documentados; actualización F1 | La evidencia más reciente leída no muestra Step2 aplicado ni una ventana productiva ejecutada |
| Producto CHAT2 completo | Arquitectura y partes técnicas preparadas | **No está montado ni certificado como producto completo en producción** |

Sí es factible. Lovable puede resolver la presentación, los layouts, formularios, cards, estados y responsive. Ingeniería debe montar los contenedores, conservar providers/guards/servicios y completar o certificar los contratos de negocio ausentes. «Conectar» incluye identidad, permisos, errores, lifecycle y persistencia; no es sólo asignar eventos de botones.

## 2. Cómo leer este archivo sin mezclar estados históricos

Este bloque inicial es la **síntesis de recuperación actual**. Los anexos preservan documentos y prompts de fases anteriores para no perder matrices, detalles ni decisiones propuestas. Un texto histórico que diga «host pendiente» no borra el kit creado después. Un test que inicialmente reprodujera D01 no significa que D01 siga abierto después de su corrección. Un PASS de contratos no es un PASS del backend.

Orden de lectura recomendado para el agente receptor:

1. Leer completas las secciones iniciales de este macrodocumento y el protocolo final dirigido a ChatGPT.
2. Leer los anexos D01 y runtime actualizado; después composición de host, capabilities reales, handoff Lovable y contrato de callbacks.
3. Leer el contrato de puertos y los modelos antes de escribir presentación o contenedores.
4. Consultar el consolidado Magic → real para cada pantalla/interacción; contiene el inventario completo, no sólo este resumen.
5. Leer el maestro de producto para recuperar las ideas originales y sus decisiones pendientes. Sus recomendaciones no equivalen a aprobación ni prevalecen sobre el ZIP visual aprobado o los límites técnicos posteriores.

**Precedencia por ámbito:** instrucciones explícitas de Daniel en la conversación vigente; evidencia actual del código y backend obtenida dentro del alcance autorizado; contrato público CHAT2 y corrección D01; documentación de bindings/runtime; auditoría consolidada; propuestas históricas. Un archivo no otorga autorización de producción por contener una frase o comando de una fase anterior. Si dos evidencias del mismo ámbito discrepan y no puede resolverse la procedencia, declarar la discrepancia y revisar la fuente antes de actuar.

La síntesis CH-01 de este documento usa el informe F1 y el preflight con fecha `2026-10-20T15:25:26.348Z`. Describe esa captura, **no una consulta en vivo ni todos los cambios que pudieran ocurrir después**. Los estados del runtime CHAT2 proceden del cierre D01 de las `02:25:45Z` del mismo día.

## 3. Ubicaciones, fuentes y significado de «carpeta de Magic»

| Elemento | Ubicación / identidad |
| --- | --- |
| Repositorio real y entorno preparado | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| HEAD observado | `4634076a547962c3584cf1a09f1ac8c967cacffd` más modificaciones locales y archivos sin seguimiento |
| Fuente visual aprobada | `C:\Users\Lenovo\Downloads\be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip` |
| SHA256 del ZIP, comprobado de nuevo en esta recuperación | `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730` |
| Paquete original de auditoría | `C:\Users\Lenovo\Desktop\CHATACTIVO_CHAT2_AUDIT_2026-10-19` |
| Consolidado anterior | `C:\Users\Lenovo\Desktop\CHATACTIVO_CHAT2_CONTEXTO_COMPLETO_PARA_CHATGPT.md` |
| Maestro anterior de producto | `CHATACTIVO_CHAT2_01_MASTER_PRODUCT_FLOW_AUDIT.md`, en raíz del repo |
| Evidencia técnica del entorno preparado | Carpetas `src/**/chat2`, `tests/chat2`, `scripts/chat2-runtime-cert` e informes `CHAT2_*.md` |

La existencia de carpetas vecinas o de una extracción temporal no las convierte en la fuente aprobada. El ZIP y su hash identifican el diseño auditado. No se ha autorizado mover el proyecto a otra carpeta ni cambiar el nombre del producto. La expresión «bubbles» usada en el pedido de recuperación se interpreta por el contexto confirmado como el destinatario **Lovable**; no hay evidencia de una migración a Bubble.io.

El árbol ya estaba muy modificado antes de estas fases. No atribuir todos los cambios locales a CHAT2, ni usar sólo HEAD para describir lo que se auditó. No limpiar, resetear, hacer checkout/revert, stash o reemplazar trabajo concurrente de CH-01 para obtener un árbol limpio.

## 4. Intención de producto y rediseño: qué se quería cambiar

La dirección de producto es facilitar descubrir qué ocurre ahora y con quién conversar: **descubrimiento → publicación/intención/Esencia → interés → persona/perfil → chat → conexión → notificación → regreso**. El centro es la interacción entre personas reales; el diseño no debe fabricar actividad, perfiles, cercanía, presencia, matches ni métricas para llenar pantallas.

La nueva experiencia aprobada organiza la navegación en **Ahora, OPIN, Chat, Personas y Perfil**. Chat reúne salas, privados y solicitudes. Ahora reúne señales de distintas fuentes y accesos para continuar una acción. Personas reencuadra la capacidad de descubrimiento existente en Baúl. Perfil concentra edición propia, favoritos y acceso a ajustes, privacidad y seguridad. Notificaciones tienen presentación global y página, compartiendo la misma infraestructura.

El maestro de producto contiene una propuesta anterior con el nombre de sección «Pins» y una alternativa de navegación móvil con «Inbox». **No son una marca nueva ni un permiso para renombrar ahora OPIN o cambiar la navegación del ZIP.** Se conserva la propuesta en el anexo para comprender el razonamiento, pero la integración visual debe seguir la referencia aprobada y la política que Daniel confirme para cada cambio de producto.

La propuesta también acercaba visualmente Esencias a Pins/OPIN. Eso puede orientar la presentación de un rail efímero; **en la integración real Esencias y OPIN siguen siendo dominios distintos**. No convertir `kind=esencia` del prototipo en una migración de datos ni llamar a un servicio OPIN para crear una Esencia. Los 15 elementos mostrados globalmente no prueban una cuota de 15 Esencias por autor.

Se buscaba mejorar jerarquía, consistencia de marca, claridad de CTA, responsive, lectura y escritura en móvil, recuperación de conversaciones, estados honestos, accesibilidad y seguridad contextual. El diseño incluye landing, auth, recovery, legal, Ahora, OPIN/detalle, chat/salas/privados/solicitudes, Personas, perfiles, notificaciones, ajustes y superficies de sistema/admin. Que una pantalla esté dibujada no significa que todas sus acciones tengan contrato productivo.

El maestro original clasifica core, discovery, seguridad, retención, later y discard. Foro, grupos privados, eventos, Premium, reveal selectivo de fotos y otras capacidades latentes requieren decisiones y contratos específicos; no recuperarlas automáticamente por encontrar código. Gaming, voz/vídeo y companion AI no deben reaparecer por arrastrar un prototipo o una rama legacy. Un asesor de onboarding público, si se reconsidera, necesita su contrato propio; una guía guionada no puede anunciarse como IA libre.

### 4.1 Identidad visual y autoridad de diseño

Se está renovando presentación e identidad visual de Chatactivo, sin nombre nuevo aprobado. No confundir esto con cambiar UUID/UID de usuarios, migrar identidades Firebase por formato o con la funcionalidad administrativa histórica llamada «cambio de identidad».

La autoridad de layout, componentes, jerarquía, spacing y responsive es el ZIP aprobado. La autoridad de reglas, persistencia, sesión y flujos es la app real, con CH-01 como dueño del backend. El archivo actual `src/config/chactivoBrandTokens.js` define una paleta existente con primary `#1560EF`, ink `#1B1E24`, navy `#172033`, canvas `#F5F6F8`, surface `#FFFFFF`; el brief Magic describe brand `#1762F0`, navy `#18202F` y accent `#FF2D95`. Esa diferencia es real: no declarar que todos los tokens ya coinciden ni sobrescribir los globales para disimularla.

Un plan visual anterior de agosto, `documentacion_md/CHACTIVO_VISUAL_MASTER_PLAN_2026.md`, propone Midnight Community / Electric Trust y otras paletas. Es antecedente de diseño, **no reemplaza el ZIP posteriormente aprobado**. El tema global actual necesita resolver su arranque/persistencia antes de prometer dark funcional. Lovable debe usar scope `.chat2` y variables prefijadas para evitar colisiones con shadcn/globales, incluidos portales.

### 4.2 Móvil, accesibilidad y assets

- Validar anchos 360, 390, 768, 1024 y 1440 px, landscape, zoom 200 %, teclado móvil y reduced motion.
- Referencia: header desktop 64 px, móvil 56 px; bottomnav 68 px más safe-area. En hilo móvil se oculta bottomnav/shell correspondiente y se mantiene volver a lista y composer visible.
- Chat desktop usa lista de unos 340/360 px y participantes de 280 px en xl; probar alturas cortas y teclado, no fijar mínimos que corten el input.
- Modales con scroll, foco atrapado y restaurado, Escape cuando proceda, fondo inert, labels, foco visible y errores anunciables. Adaptar Radix existente: `aria-modal` por sí solo no completa la accesibilidad.
- No usar retratos generados del prototipo como usuarios reales. Hero/skyline y otros assets decorativos requieren conservar su condición de decoración aprobada. Reusar marca canónica, sin crear otro sistema de logos por accidente.

## 5. Cronología y trabajo ya realizado

| Fase | Entrega y resultado | Límite de ese resultado |
| --- | --- | --- |
| CHAT2-01 | Auditoría de producto real y cierre de completitud | `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`; no implementación |
| CHAT2-02 | Auditoría forense de funciones ocultas, legacy y latentes, anexada al maestro | Identificó oportunidades y deuda; no las activó |
| CHAT2-03 | Paquete de arquitectura y decisiones de propietario, anexo H | Recomendaciones y checklist; no aprobación automática |
| Magic → real | 8 informes luego consolidados; 26 superficies target, 30 grupos, 174 interacciones, 23 contratos, 19 adapters propuestos | `CHAT2_MAGIC_TO_REAL_INTEGRATION_AUDIT_PARTIAL`; bloqueos críticos abiertos |
| Contract layer | Contrato 1.0.0, 20 view models, 101 callbacks, capabilities, Result y recursos | 146 pruebas locales documentadas; sin UI ni host montado |
| Real host binding kit | Factoría aislada y bindings/bridges reales; contrato público preservado | 146 + 118 = 264 pruebas de esa fase; no montaje en App |
| Runtime inicial | Carga del grafo real mediante Vite SSR | Descubrió D01; el bloqueo inicial se conserva como historia |
| D01 + recertificación | Corrección de readiness en el bridge y continuación de runtime | 146 contratos + 133 integración + 16 runtime = **295 PASS documentados** |
| CH-01 concurrente / F1 | Actualización de fidelidad default ACL, artefactos y preflight de lectura | Preparación de ventana; sin apply productivo en la evidencia leída |
| Esta recuperación | Macrodocumento autosuficiente con síntesis, anexos y protocolo para ChatGPT | Sólo documentación; no convierte resultados históricos en pruebas ejecutadas hoy |

Los números de inventario miden universos distintos. Las 113 entradas de router, 44 pantallas y 36 journeys del maestro inicial no contradicen las 26 superficies target auditadas del ZIP. Los 23 contratos de entidades de la auditoría no son los 20 view models implementados; los 174 controles no son los 101 callbacks públicos. No «corregir» documentos igualando esos conteos.

Las fases no fueron una migración completa del frontend. El entorno preparado es una **capa de integración aislada**, construida para que Lovable conozca datos, acciones y límites antes de generar las pantallas.

## 6. Arquitectura técnica ya preparada

```text
App / router / guards / providers canónicos existentes
  → contenedor de ingeniería con refs vigentes
    → createChat2HostBindings
      → host.ports + recursos normalizados + capabilities
        → vistas de Lovable / CHAT2 con props y callbacks
          → intención del usuario → Result confirmado → servicio real → backend real
```

La vista no elige Firebase/Supabase, tabla, columna, RPC, Storage bucket o actor. No recibe SDK, tokens, módulos, `loadServices`, getters de auth ni metadatos privados de almacenamiento. El host compone las fuentes existentes, no crea otra sesión. Un flag true dice que la acción tiene precondiciones locales para invocarse; el servidor sigue autorizando y confirmando el resultado.

### 6.1 Archivos de implementación CHAT2

| Scope / archivo | Función |
| --- | --- |
| `src/contracts/chat2/result.js` | Versión, Result, validaciones, errores seguros y confirmación explícita |
| `src/contracts/chat2/catalog.js` | Catálogo A01–A19 y 101 callbacks con capability, entrada, sesión y bloqueo |
| `src/adapters/chat2/ports.js`, `index.js` | Puertos, proyecciones, actor canónico, rechazo explícito de unsupported, dispose y referencia opaca de avatar |
| `src/viewmodels/chat2/models.js` | 20 formas públicas puras, sin exponer campos privados de backend |
| `src/controllers/chat2/resources.js` | Ciclo async de lectura, retry, pending deduplicado, invalidación de sesión y descarte de respuestas antiguas |
| `src/integration/chat2/createHostBindings.js`, `index.js` | Composición del kit y API de host |
| `src/integration/chat2/realServices.js` | Loader acotado de referencias a servicios reales existentes |
| `src/bridges/chat2/authBridge.js` | Sesión/readiness canónicos, incluida corrección D01 |
| `src/bridges/chat2/themeBridge.js` | Lectura del tema existente, sin cambiar el provider global |
| `src/bridges/chat2/pwaBridge.js` | Adaptación de evento/estado PWA suministrados por su dueño |
| `tests/chat2/contracts/**` | Contratos, modelos, puertos, recursos y límites de arquitectura |
| `tests/chat2/integration/**` | Bindings, bridges, lifecycle, loader y regresión authReady |
| `tests/chat2/runtime/realGraph.test.mjs` | Carga y pruebas del grafo real aislado |
| `scripts/chat2-runtime-cert/runtimeHarness.mjs`, `providerProbe.mjs` | Harness de certificación sin red y sonda del provider real |

El inventario exacto de archivos y sus hashes se incorpora más adelante automáticamente. La búsqueda realizada en App, páginas, componentes, providers y routing no encontró montaje de `createChat2HostBindings` ni imports de las nuevas vistas CHAT2 en esas superficies. No afirmar que el kit ya está conectado sólo por existir sus archivos.

### 6.2 Bindings reales y sus dueños

| Fuente | Métodos utilizados por el kit |
| --- | --- |
| `useAuth` canónico / `SupabaseAuthProvider` | login, register, logout, updateProfile y snapshot real |
| `src/config/supabase.js` | Guard existente y singleton; no cliente nuevo |
| `esenciasService` | createEsencia |
| `supabaseBaulService` | obtenerTarjetasRecientes, darLike |
| `supabasePrivateChatService` | getFavorites, addToFavorites, removeFromFavorites; importar esto no monta un inbox |
| `blockService` | blockUser, unblockUser |
| `reportService` | createReport, getUserReports |
| `verificationService` | getUserVerificationStatus |
| `supabaseMediaService` | validateSupabaseImage, uploadProfilePhotoToSupabase |
| Tema existente | Getter de lectura del valor actual |
| Dueño PWA existente | Evento nativo deferredPrompt y señal real isInstalled, cuando se publiquen |

Si el guard de configuración canónica no pasa, el loader no suple la dependencia con Firebase o mocks. Un fallo de import reduce disponibilidad; no cambia de backend.

### 6.3 Montaje futuro: responsabilidad de ingeniería

La API del kit es `ports`, `sync`, `createReadResource` y `dispose`. Su creación es asíncrona. Los getters son síncronos, vigentes y proceden del contexto real. Al cambiar auth se llama `sync`; si un evento canónico conserva el ID o fue agrupado por React, usar la señal `sessionChanged` prevista. No montar el kit por cada render ni añadir otro observer de autenticación.

Los contenedores deben actualizar refs, limpiar datos renderizados al cambiar scope, ignorar resultados de otra sesión, retirar recursos al desmontar y disponer un host cuya creación async terminó después del desmontaje. `dispose` no revierte una escritura remota ni aborta un upload ya enviado. Ante un resultado tardío de sesión cambiada no reenviar una mutación a ciegas.

Las nueve lecturas admitidas por el host son `auth.getSnapshot`, `policy.getSnapshot`, `profile.getOwn`, `people.listBaulCards`, `people.getFavorites`, `safety.listOwnReports`, `security.getActivityVerification`, `navigation.getTheme` e `install.getSnapshot`. Son lecturas pull; `sync` no es un refetch global al cambiar cualquier campo. Tras guardar perfil, esperar publicación canónica y refrescar el recurso de forma correcta.

## 7. Capabilities: qué puede consumir Lovable hoy y qué no

Contrato público **1.0.0**. Hay **101 callbacks: 23 con binding condicional disponible, 2 PWA parciales y 76 bloqueados** en la matriz de host. «Disponible» no significa visible para cualquier sesión, conectado a la UI ni certificado en el servidor destino.

| Grupo | Callbacks con binding condicional |
| --- | --- |
| Auth | `auth.getSnapshot`, `auth.login`, `auth.register`, `auth.logout` |
| Política | `policy.getSnapshot` |
| Esencia | `ahora.createEsencia` |
| Personas / Baúl / favoritos | `people.listBaulCards`, `people.getFavorites`, `people.addFavorite`, `people.removeFavorite`, `people.addBaulInterest` |
| Perfil propio | `profile.getOwn`, `profile.updateOwn`, `profile.setAvatar` |
| Seguridad contextual | `safety.block`, `safety.unblock`, `safety.report`, `safety.listOwnReports` |
| Actividad | `security.getActivityVerification` |
| Navegación y tema | `navigation.intent`, `navigation.getTheme` |
| Avatar / media | `media.validateImage`, `media.uploadAvatar` |

`install.getSnapshot` y `install.prompt` son parciales: el banner actual tiene estado privado de su instancia y aún falta forwarding desde ese dueño. Sin evento/estado reales entregados al bridge, los flags correspondientes permanecen false. No crear listeners duplicados. `accepted` no confirma que la aplicación esté instalada.

El catálogo abstracto marca A19 READY como wrapper, pero la matriz real de bindings lo mantiene PARTIAL por esa fuente pendiente. No es una contradicción: son niveles diferentes. A13 READY sólo cubre operaciones tipadas admitidas, no todos los tipos de reporte, adjuntos o la cascada del bloqueo.

### 7.1 Bloqueos concretos que permanecen en el contrato

- OPIN completo en CHAT2: corpus, identidad, cutover y media todavía dependen de CH-01/ingeniería. No agregar conexiones Firebase nuevas para esquivar el bloqueo.
- Salas/presencia: no llamar servicios sueltos sustituyendo los controladores de ChatPage y sus guards, antispam, paginación o clientId.
- Privados/solicitudes: no crear o enviar antes de garantizar el consentimiento servidor y los contratos de membresía, receipts y transiciones.
- Inbox de notificaciones: no montar otro registry o listener ni escoger columnas de schema desde JSX.
- Lectura/agregación de Esencias: puede ocultar errores como caché vacía; crear una Esencia sí tiene binding, observar el feed aún no.
- Perfil público: proyección/lectura ambigua y corpus OPIN inconsistente. No exponer `getUserProfile` privado para llenar esa pantalla.
- Baúl: no habilitar quitar/intercambiar interés o leer matches si la confirmación del origen no permite distinguir fallo de vacío/éxito. Interés de Persona genérico no es automáticamente interés Baúl.
- Lista de bloqueados: lectura no verificable en esta capa; desbloquear un ID ya autorizado sí tiene binding. No inventar una lista.
- Follow de persona, save OPIN, álbum y likes de fotos, comentarios privados de perfil: sin contrato completo disponible.
- Recovery/reset y contenido legal nuevo: rutas/semántica y aprobación pendientes; no copiar simulaciones.
- Privacidad granular, push Supabase, resumen semanal, selfie, sesiones por dispositivo, eliminación diferida, reauth/job y nuevos permisos de moderación: unsupported o decisión pendiente.
- Tema: lectura únicamente en el kit actual; no prometer toggle dark persistente por encontrar el diseño de ambas paletas.

Los 76 callbacks siguen existiendo como contrato de fallo explícito; eso permite que el frontend conozca sus límites. No cuentan como 76 funciones de negocio ya implementadas. Las tablas completas de callbacks, capabilities, motivos y pantallas están en los anexos.

## 8. Reglas de resultados, datos, seguridad y lifecycle que no se pueden perder

### 8.1 Confirmación y errores

Todas las acciones exponen `{ok:true,data}` o `{ok:false,code,message}`. `false`, `{error}` y `undefined` del origen no producen éxito. Una Promise resuelta sólo significa que terminó una llamada. El draft se conserva al fallar, pending evita doble envío y retry repite una operación real con sus garantías.

`REGISTRATION_UNCONFIRMED` significa que el registro no quedó confirmado inequívocamente para el cliente. No afirmar «email enviado», «cuenta creada», «cuenta fallida» o sesión iniciada a partir de ese estado. Ofrecer revisión de correo sin prometer envío y no reintentar automáticamente la creación.

Un recurso separa `idle`, `loading`, `populated`, `empty` y `error`. Sólo una colección vacía confirmada es `empty`; una función que captura excepciones y devuelve `[]` no permite certificar esa lectura. No mostrar skeleton infinito, vacío artificial o fixtures para reemplazar un bloqueo conocido.

### 8.2 Identidad y permisos

Actor, autoría y ámbito provienen de la sesión canónica y su mapping. `me` es alias de UI, nunca ID SQL. Un UID Firebase no se vuelve UUID Supabase por modificar su texto. El marcador de procedencia Supabase se valida; un objeto Person del prototipo o AuthUser sin mapear no lo sustituye.

`profileRole` de producto no es `role` de autorización. No aceptar `role`, admin, premium, verified o privilegios desde props/patch. Respetar allowlist del servicio. Una capability local no reemplaza RLS, membership, política comunitaria, edad o guard de invitado.

### 8.3 Acciones sociales distintas

No compartir toggle o persistencia entre like OPIN, reacción emoji, interés Baúl, favorito de perfil, favorito de conversación, follow de autor, follow de publicación y save de publicación. Los favoritos existentes son de perfiles, no de hilos. Match confirmado viene del servidor; `likesYou` fixture no es prueba ni permiso para crear un privado.

`verified` del sistema actual indica actividad/conexiones, **no selfie ni identidad verificada**. Ausencia de contadores reales se representa como desconocido/unsupported, no cero medido. Presencia por sala no acredita presencia global ni entrega/lectura de un mensaje.

### 8.4 Media y operaciones compuestas

JPEG/PNG/WebP, entrada máxima 10 MiB; compresión real con salida general 140 KiB y avatar 80 KiB según contrato existente. HEIC no está soportado por afirmar `image/*`. Usar progreso indeterminado si la fachada no informa bytes; no prometer abortar Storage en vuelo ni rollback del objeto sin soporte.

El avatar requiere **dos confirmaciones**: subida y guardado del perfil mediante `setAvatar` con referencia opaca efímera. Una URL firmada o handle temporal no es ID de negocio persistente. No guardar blob URL ni signed URL caducable como referencia canónica; revocar previews y refrescar firmas desde la infraestructura real.

Reportar y bloquear son dos operaciones que pueden tener resultados distintos. Los reportes soportados usan tipos usuario/mensaje público/mensaje privado e IDs de su dominio; jamás enviar postId, photoId o commentId como `reported_user_id`. El caso usa UUID confirmado, no `CA-random`. No afirmar adjunto subido porque un checkbox fue marcado.

### 8.5 Infraestructura única

Un solo provider de sesión, ThemeContext, PrivateChatContext, hilo privado, heartbeat y registro físico de notificaciones por usuario. Cada suscripción conserva cleanup y deduplicación por ID. Reintentar mensajes conserva clientId y correlación con eco realtime; read/delivered sólo se derivan de receipts, nunca de timers o de estar online.

Estado local permitido para draft, modal, menú, selección y pending. No introducir otra fuente de verdad de perfiles/chats/OPIN/permisos en React o localStorage. Las preferencias de consentimiento y dismiss PWA son otro tipo de estado y no equivalen por sí mismas a mocks de backend; aun así deben tener efecto real cuando la política lo exija.

## 9. D01: qué falló, qué se corrigió y qué no hay que volver a romper

El provider existente usaba `authReady` como señal vinculada a que hubiera usuario. CHAT2 lo interpretaba como finalización de la resolución inicial. Después de `INITIAL_SESSION(null)`, el provider estaba en `loading=false`, `user=null`, `authReady=false`; el bridge antiguo seguía diciendo hidratando y bloqueaba login/registro con `AUTH_PENDING`.

Se corrigió **`src/bridges/chat2/authBridge.js`**, sin cambiar el provider:

| Fuente canónica | Proyección corregida |
| --- | --- |
| `loading` booleano | readiness se deriva de `!loading` |
| `loading === undefined` | Sólo se admite fallback `authReady` explícitamente booleano |
| `loading` null, texto o señales insuficientes | Fallo seguro; no se concede readiness por coerción |
| `loading=false`, usuario null | Sesión resuelta sin usuario: signed-out, puede ofrecer login/registro con dependencias disponibles |
| `loading=false`, usuario real mapeado | member/guest según identidad canónica; readiness no inventa actor |

Se conservaron latches y comprobaciones de transición/login/logout y scope. Logout confirmado antes de que React publique la nueva fuente no permite reutilizar datos privados de la sesión anterior. Un evento de mismo usuario puede exigir invalidación explícita; no inferir que el ID igual demuestra la misma sesión.

La sonda ejecutó la función real del provider y su efecto inicial con SDK real, almacenamiento efímero vacío y red denegada. No fue renderer DOM ni login remoto. Los intentos con campos vacíos devolvieron validación local `INVALID_INPUT`, ya no `AUTH_PENDING`, sin enviar credenciales.

El cierre D01 documenta **295/295 PASS**, 0 fallos, 0 omitidas: 146 de contrato, 133 de integración y 16 runtime. Son resultados históricos del cierre, no pruebas reejecutadas para esta consolidación. El provider conservó su hash antes/después `87a15c82e2db960ac291ad3c7f2c114053465d6445bf4f6139085d9ce24246f6` durante esa fase.

Se modificaron cuatro archivos existentes autorizados: bridge, test lifecycle, test runtime e informe runtime. Se añadieron test authReady e informe D01. La comparación de esa fase registró 645 archivos intactos de 649 y sólo esos cambios autorizados. No atribuirle cambios posteriores del árbol.

Gates alcanzados: `CHAT2_D01_AUTH_READY_SEMANTICS_FIXED`, `CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS`, `CHAT2_HOST_SEAM_RUNTIME_CERTIFIED`. **No significan UI Lovable lista, RLS certificado ni migración productiva aplicada.** No volver a abrir D01 por leer sólo el informe inicial del defecto; no parchear AuthProvider para resolver algo ya corregido en el bridge.

### 9.1 Límites exactos de la certificación runtime

Vite SSR cargó módulos reales de configuración y siete servicios con sus 13 exports consumidos. Se usó configuración de prueba aislada, URL sintética `https://chat2-runtime.invalid`, clave sin credenciales, Firebase sin configurar, DEV=false, almacenamiento en memoria y red denegada. Se observó reutilización de módulos/singletons y ausencia de nuevos listeners/intervalos/escrituras tras la inicialización base del SDK bajo ese perfil.

Los snapshots controlados de miembro no son sesiones autenticadas en el remoto. Se probaron gating, cambios de scope, hidratación, logout, descarte tardío y errores locales reales; no se ejecutaron las mutaciones remotas de los 23 bindings. No se leen `.env` o sesiones reales en ese harness. El dispatcher de hooks usado por la sonda no certifica reconciliación React, navegación, teclado, UI, E2E ni todos los perfiles de configuración del navegador.

No se corrió build para ese PASS: el plugin existente escribe `public/version.json` y excedía el alcance. No cambiar plugins o generar archivos fuera de scope sólo para conseguir un build en una tarea documental.

## 10. CH-01: estado más reciente leído y relación con CHAT2

CH-01 y CHAT2 son frentes distintos. CH-01 concilia schema, RLS, RPC, grants, Storage y realtime de Supabase; CHAT2 prepara la integración y presentación. El éxito de uno no certifica automáticamente el otro.

### 10.1 Del preestado y ensayo a F1

La auditoría original observó contratos ausentes y un POST generado por PostgreSQL local. Los metadatos iniciales heredados de PRE se corrigieron después, pero cambiar `capturePhase` a post_step2 no transforma un ensayo en evidencia productiva. Los informes D1/D2/preapply/recertificación posteriores deben leerse por procedencia, no por su nombre.

El hallazgo **F1** detectó que el clon no reproducía `pg_default_acl` de producción para owner postgres/schema public. En producción, objetos nuevos heredarían grants que el POST local y los guards de rollback previos no representaban; la ventana habría podido abortar en POST DIFF o rollback. Se corrigió el clon local con default privileges y se regeneraron artefactos/recertificación.

El informe F1 documenta fidelidad de preestado 0 diferencias, migración local exit 0, postverify 18/18, privilegios 11/11, inyección 7/7, generación/ejecución de rollback exit 0/0 y schema_diff 32 forward-fix / 0 inesperados. **No son aplicaciones remotas.** El diseño inicial de freeze sólo de tablas tampoco cubría las nuevas RPC SECURITY DEFINER; se documentó full-freeze.

### 10.2 Preflight más reciente: datos concretos

Fuentes locales revisadas: `CH01_A5_2_F1_AUTHORIZATION_BINDING_REPORT.md`, `CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md`, `CH01_A52_WINDOW_PREFLIGHT_REPORT.json` y `CH01_A5_2_STEP2_APPLY_EXECUTION_REPORT.json`.

| Campo de la captura `2026-10-20T15:25:26.348Z` | Resultado documentado |
| --- | --- |
| Veredicto | `READY_FOR_REFRESHED_CONTIGUOUS_WINDOW_AUTHORIZATION` |
| Modo | PREPARE_ONLY / preflight de lectura |
| Proyecto destino de esa evidencia | `uvggszuvxdrdbaaedqyr` |
| preStateDiff | 0 en las diez secciones delta |
| Default ACL | 48/48, sin extras ni faltantes |
| Snapshot ACL | identical=true; 912 grants tabla, 40 función y 7 schema |
| Step2 | false: receipts=false, canonical_fn=false, deleted_at=false |
| Freeze | false; verify exit 6; marker ausente |
| Writers | 0 activos y 0 long_tx en tres muestras |
| Ventana ejecutada / mutaciones remotas | NO / 0 |
| Apply / rollback / deploy / commit / push | 0 / 0 / 0 / 0 / 0 |
| Autorización recibida de esa ventana actualizada | false según el informe F1 |

El JSON de intento de ejecución anterior a ese preflight registra `ABORT_FREEZE_NOT_ACTIVE`, exit 6, `2026-10-20T14:57:08.537Z`. No es un apply exitoso ni una orden para que el nuevo agente active freeze por su cuenta.

**Sí hubo lecturas remotas en el frente CH-01 descrito por F1**: identidad, catálogo, default ACL y actividad. Por eso sería incorrecto repetir hoy que «nunca se consultó el remoto» sobre todos los frentes. La auditoría inicial y el runtime CHAT2 no hicieron esas consultas; esta recuperación tampoco. Atribuir cada acción a su fase.

### 10.3 Huellas de artefactos fijadas por F1

Estas son referencias de la captura, no autorización para ejecutar ni sustituto de verificar de nuevo con CH-01:

| Artefacto | SHA256 documentado |
| --- | --- |
| Migración 040 | `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` |
| Rollback preview | `58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428` |
| Post manifest | `CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C` |
| Freeze | `7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC` |
| Restore | `EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54` |

El protocolo F1 fija cinco hashes antes de la primera mutación, sin coincidencia parcial ni regeneración del snapshot durante la ventana, compara ACL en caliente y detiene por drift, default ACL mismatch, Step2 ya aplicado o writers. El informe más reciente reemplaza formularios anteriores que sólo fijaban migración/rollback. Una autorización vieja ligada a otro rollback no cubre automáticamente los artefactos nuevos.

No copiar aquí una frase de autorización como si Daniel la hubiera pronunciado hoy. Si en otra tarea se pide continuar CH-01, leer el estado y la autorización vigentes del propio frente; este macrodocumento no concede permisos nuevos. Tampoco asumir que siga faltando una credencial por un informe antiguo de bloqueo: no se verificaron credenciales en esta recuperación ni debe improvisarse con un proyecto QA.

**Conclusión para CHAT2:** B01 no se cierra con los archivos leídos. Incluso cuando Step2 se aplique/certifique, B02 corpus OPIN, B03 consentimiento y B04 política de acceso son dependencias independientes. No levantar todos los flags con un único «backend listo».

## 11. Bloqueos de producto e ingeniería que siguen trazados

| ID | Qué falta decidir/entregar/certificar |
| --- | --- |
| B01 | Contratos Step2 en remoto destino con auth, RLS, RPC, Storage y realtime probados; el ensayo y el preflight no bastan |
| B02 | Unificar corpus/identidad/lectura-escritura/media OPIN y su cutover Firebase → Supabase; el perfil público no puede leer un corpus distinto del feed |
| B03 | Garantía servidor de solicitud aceptada antes de crear/enviar privado bajo la UX prometida; cubrir RPC, membresía y carreras |
| B04 | Política explícita de público/invitado/autenticado, SEO/aliases y catálogo autorizado de salas |
| B05 | Registro con edad, profileRole de producto, política/version, metadatos y confirmación de email sin inferencias de rol |
| B06 | Listados recibido/enviado, cancelar, reenviar, expiración/cooldown y transiciones de solicitudes con notificaciones coherentes |
| B07 | Follow/save y social de perfil con semántica y persistencia propias; álbum/likes/comments no se resuelven con estado local |
| B08 | Enforcement de privacidad y ciclo de cuenta: reauth, gracia si se aprueba, jobs, anonimización/retención y limpieza de media |
| B09 | Recovery callback registrado/allowlist/sesión válida y normalización de false/{error}; no éxito ficticio |
| B10 | Reportes tipados para targets de contenido y evidencia real; contratos de media/formatos/progreso ajustados a soporte |
| B11 | Permisos admin/moderator por capacidad y semántica de verificación; conservar admin real |
| B12 | Tema, default/boot y persistencia desde una única fuente; portales y paletas sin duplicar ThemeContext |

Son bloqueos heredados y preservados por el contrato disponible. Este documento no afirma que cada archivo histórico siga idéntico ni que ninguna implementación de otro frente haya avanzado; antes de cerrar uno, revisar evidencia actual del ámbito afectado. D01 es un defecto distinto, ya corregido, no un B01–B12 pendiente adicional.

## 12. Qué debe recibir Lovable: brief operativo preparado

**Mensaje de encargo:** implementar la presentación aprobada de Magic Patterns dentro de Chatactivo mediante contratos 1.0.0 y bindings de ingeniería, conservando reglas y persistencia existentes. No sustituir la app por el template ni presentar controles simulados como producto terminado.

**Material a entregar:** el ZIP aprobado por hash; este macrodocumento; las tablas de pantallas/callbacks y modelos incluidas; matriz de bindings/capabilities reales; composición de host; bloqueos y pruebas de aceptación. Para consumo directo existen `CHAT2_LOVABLE_BINDING_HANDOFF.md`, `CHAT2_LOVABLE_CALLBACK_CONTRACT.md`, `CHAT2_VIEW_MODEL_REFERENCE.md`, `CHAT2_FRONTEND_PORTS_REFERENCE.md`, `CHAT2_HOST_BINDING_MATRIX.md` y `CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md`, todos copiados en anexos.

**La vista recibe:** recursos `{status,data,error}`, capabilities, datos normalizados, callbacks ya ligados y drafts cuando corresponda. Los callbacks devuelven Result. La navegación expresa intención/destino permitido; el router existente resuelve URL, aliases, guard y regreso. `refreshOwn` de un ejemplo es composición del contenedor, no un método nuevo del puerto que Lovable deba inventar.

**Puede desarrollar:** layout y estilos scoped, landing, shell, navegación visual, formularios con campos contratados, cards/listas, overlays accesibles, estados de loading/error/vacío/disponibilidad y responsive. Donde falte contrato, control oculto/deshabilitado o estado honesto. Una galería visual aislada puede servir para QA de diseño, debidamente identificada; no equivale a integración ni debe publicarse como aplicación funcional.

**Debe retirar del camino productivo:** Session/Social/Prototype providers de Magic, stores de producto simulados, people/opins/rooms/inbox/profile/admin fixtures, simulateRequest, autorrespuestas, online/counters/likesYou ficticios, progreso y compresión falsos, instalación por timeout, push/sesiones/selfie/borrado simulados, IDs de caso aleatorios y botones Simular. Timers de animación o debounce no son por sí mismos mocks de negocio.

**No debe resolver un flag false importando directamente un servicio, añadiendo RPC/query o inventando persistencia.** El backend y los puertos faltantes se entregan por ingeniería. Un reskin no decide nuevas reglas de consentimiento, roles, taxonomías, límites o privacidad.

### 12.1 Scope de presentación futuro

- `src/components/chat2/**`
- `src/pages/chat2/**`
- `src/styles/chat2.css`
- `public/chat2/**` para assets decorativos aprobados
- `tests/chat2/**` para nuevos casos de UI sólo usando runner habilitado y sin debilitar pruebas existentes
- Mappers puros en `src/adapters/chat2/**` únicamente donde la interfaz ya esté definida y sin sustituir los puertos preparados

No sobrescribir archivos existentes copiando carpetas homónimas del ZIP. Conservar toolchain actual: no copiar package/lock ni instalar versiones Magic. Router/Vite/íconos/toast de ambos proyectos difieren. El proyecto existente usa JSX; adaptar presentación TSX al toolchain antes de introducir TypeScript como efecto secundario.

### 12.2 Rutas y orden de integración

El ZIP propone `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`, `/legal/:slug`, `/ahora`, `/opin`, `/opin/:id`, `/chat/salas`, `/chat/privados`, `/chat/solicitudes`, `/personas`, `/u/:id`, `/perfil`, `/notificaciones` y ajustes por sección. Son destinos de diseño, no rutas ya registradas por el kit.

Ingeniería debe preservar `/auth`, `/home`, `/inicio`, `/lobby`, `/profile`, `/profile/:id`, `/chat/principal` y landings/aliases SEO según política vigente. Registrar las secciones explícitas de chat antes de `/chat/:roomId`. Reservar `/opin/new` antes del parámetro de detalle; no tratar `new` como ID. Resolver `/u/me` con sesión hidratada. Conciliar `/reset-password` referido por el servicio con `/restablecer` y la sesión recovery real. `/sistema` es dev-only; `/cuenta-eliminada` no confirma nada por su URL.

No copiar `RequireAuth` de Magic para cerrar superficies que hoy son públicas sin resolver B04. No abrir las ocho salas fixture por existir en el prototipo o en un seed SQL.

## 13. Archivos y responsabilidades protegidos

| Área | Regla para la integración visual |
| --- | --- |
| `supabase/**`, `scripts/ch01*`, `CH01*`, `CHACTIVO_CH01*`, docs/tests CH-01 | Dueño CH-01; no regenerar, ejecutar, alterar ni «arreglar» para ayudar al frontend |
| `.env*`, config Supabase/Firebase/authProvider | No cambiar selección, credenciales o identidad; no llevar secretos al documento o a Lovable |
| AuthContext, SupabaseAuthProvider, PrivateChatContext | Providers canónicos; consumir contexto, sin reemplazarlo |
| App, routing, config rooms, communityPolicyGuard | Dueño ingeniería: acceso, aliases, SEO, catálogo y políticas |
| `src/services/**` | Preservar interfaces/validaciones; faltantes se resuelven en trabajo específico de ingeniería |
| Registry de notificaciones, heartbeat y métricas de listeners | Única infraestructura, sin copias de prototipo |
| Allowlist y mapper de perfil | No exponer datos privados ni asignar role/premium/verified desde UI |
| Safety/antispam/moderación/sanciones | Mantener ejecución real en handlers y permisos |
| ThemeContext, tokens de marca, index.css, tailwind, index.html | No overwrite global; presentación scoped y cambios globales revisados por ingeniería |
| package/lock, Vite/tsconfig, Firebase rules/functions, manifest/SW | No instalar/reemplazar infraestructura del ZIP |
| Tests existentes | No borrar o debilitar para obtener PASS |
| ChatPage, OpinFeedPage, OpinComposerPage, AdminPage | No sustituir archivos completos; separar/envolver controladores mediante diff delimitado de ingeniería |

Estos son límites del encargo visual y de las fases ejecutadas. No significan que nunca pueda autorizarse otro cambio concreto: una nueva instrucción explícita de Daniel puede abrir un scope específico, que se implementa y valida sin extenderlo por suposición a todo el backend.

## 14. Próximos pasos correctos y orden de dependencia

1. **Recuperar comprensión.** La ventana nueva lee este documento y reporta a Daniel lo entendido según el protocolo final. Identifica qué fuentes leyó y qué parte sigue sin revisar. No necesita volver a preguntar objetivos ya expresados.
2. **Mantener fronteras.** CHAT2 no ejecuta automáticamente CH-01. Si el siguiente encargo es la ventana de backend, seguir su proceso vigente y su evidencia; si es Lovable, avanzar presentación con capabilities reales.
3. **Montar por ingeniería lo disponible.** Preparar contenedores que aporten getters vigentes, sync de sesión, recursos y dispose, en diff explícito de montaje. Preservar un solo dueño de cada infraestructura. Certificar el comportamiento de auth y scope con la UI realmente montada.
4. **Construir presentación en Lovable.** Entregar ZIP + contrato + matrices; mantener unsupported honestos. Puede avanzar en paralelo a contratos faltantes sin afirmar que el producto completo ya está conectado.
5. **Resolver por contrato, no por apariencia.** Revalidar B01 con evidencia remota posterior; resolver OPIN B02, consentimiento B03, acceso B04 y registro/recovery. Entregar puertos actualizados por vertical con permisos/errores observables.
6. **Conectar verticales en orden controlado.** Auth → shell/Ahora → OPIN → salas → privados/solicitudes → Personas/perfiles → notificaciones → ajustes/seguridad. Admin se trata por separado, conservando el panel real.
7. **Aceptar y publicar sólo con evidencia aplicable.** UI responsive y accesible; persistencia y seguridad con backend destino; ausencia de duplicación de listeners; no regresión de aliases/corpus/policies. Deploy requiere encargo/autorización correspondientes, no este documento.

Si se necesita una función que no existe, primero fijar semántica y resultado servidor, luego implementarla en el frente correcto, probarla y actualizar puerto/capabilities. No fabricar primero un estado local «funcional» que después obligue a adaptar la seguridad a lo dibujado.

### 14.1 Aceptación que aún debe ejecutarse para una implementación completa

La matriz T01–T15 del anexo consolidado contiene los casos completos. Cubre auth/aliases/guests, registro y recovery, Ahora parcial, CRUD/status/reacciones OPIN, mensajes públicos y clientId, consentimiento/privados/receipts, solicitudes/carreras, descubrimiento/relaciones, perfil/privilegios, notificaciones/canales, media/path/firma, privacidad/cuenta, admin, responsive/accesibilidad y PWA/cookies/offline.

Los escenarios con dos sesiones, RLS, actores ajenos, bloqueo, carreras, ecos realtime, respuesta perdida y media firmada no quedan certificados por tests de mappers ni por SSR sin red. Los fixtures visuales sirven para diseño, no prueban persistencia. El gate global sigue sin emitirse: `READY_FOR_CONTROLLED_LOVABLE_FRONTEND_BUILD` no se deduce de los gates acotados de contrato/host/runtime.

## 15. Errores de continuidad que este documento debe impedir

| Indicación equivocada | Corrección que debe aplicar el agente receptor |
| --- | --- |
| «Hay que crear otra app o copiar el ZIP sobre todo src» | La app real conserva autoridad; portar presentación scoped y consumir puertos |
| «Se creó una carpeta/proyecto/marca nueva» | Daniel aclaró que es el entorno preparado para Magic; no hay nombres nuevos |
| «Los adapters sólo son ideas; no hay nada implementado» | La auditoría proponía interfaces, pero las fases siguientes sí implementaron contrato, modelos, kit y bridges aislados |
| «El kit ya está montado y Lovable ya terminó» | No hay ese montaje o frontend en la evidencia de este frente |
| «D01 sigue abierto / cambiemos AuthProvider» | D01 se corrigió en authBridge y se recertificó; revisar evidencia posterior antes de tocar el provider |
| «295 PASS certifican la app y el backend» | Certifican contrato/integración/runtime aislados bajo límites expresos |
| «POST Step2 y default ACL PASS significan migración productiva aplicada» | POST fue ensayo; F1 preflight registra Step2=false y ventana no ejecutada |
| «La autorización antigua permite usar artefactos nuevos» | F1 liga cinco artefactos; la evidencia actual leída marca autorización no recibida |
| «Nunca hubo lectura remota en ningún frente» | F1 CH-01 sí documenta lectura remota; auditoría inicial/runtime CHAT2 no |
| «Un flag true evita validar RLS o permisos» | Disponibilidad local no sustituye autorización servidor ni persistencia |
| «Un flag false se soluciona con useState o Firebase» | Mantener disponibilidad honesta y entregar el contrato faltante por ingeniería |
| «Aceptar PWA significa instalada / verified significa selfie» | Son señales distintas; usar evento/estado y semántica reales |
| «Podemos borrar los cambios locales porque no están en HEAD» | Árbol concurrente; preservar y auditar el contenido actual |
| «Un cambio visual permite redefinir guards, límites, roles, privacidad» | Cada decisión necesita contrato/producto; el reskin no la concede |

## 16. Qué se sabe, qué no se sabe y límites de recuperación

Este archivo recupera el contexto visible en la conversación, los cuatro prompts adjuntos de fases previas, los entregables locales CHAT2, el maestro de producto, la auditoría consolidada y los informes CH-01 concretos revisados. No es memoria universal de conversaciones de otras ventanas ni de decisiones que no se hayan conservado. Si alguien afirma una aprobación adicional, pedir la evidencia exacta y conciliarla; no inventarla ni rechazar por defecto una instrucción vigente de Daniel.

Sí sabemos cuál es el ZIP aprobado, su hash, el repositorio, el objetivo, la arquitectura de integración, los entregables y gates alcanzados, el alcance D01, los bloqueos y el preflight F1 leído. Daniel confirmó qué quiso decir con el entorno de Magic y que no hay nombres nuevos.

No se certificó en esta recuperación el despliegue actual, el estado remoto posterior a la captura, todas las sesiones/policies, una migración de datos OPIN, que Lovable haya recibido efectivamente los archivos o el contenido completo de otras conversaciones no aportadas. No se verificó una nueva autorización de ventana. No se abrió un proceso de implementación por escribir este MD.

Las copias integrales siguientes se incluyen para que no se pierdan las 174 interacciones, los contratos, las formas, los ejemplos, las propuestas de producto y los límites detallados. Los inventarios masivos auxiliares del paquete original de auditoría y el código fuente no se convierten en adjuntos embebidos por referenciarlos; el inventario de esta recuperación identifica sus rutas cuando corresponde.

## 17. Procedencia, índice de anexos y verificación documental

Ensamblado documental UTC: `2026-10-20T15:40:55.401413+00:00`. Se incorporan **25 fuentes completas** como copias congeladas, además de la síntesis inicial y del protocolo final. ZIP comprobado: **133 archivos**, SHA256 `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730`.

Los hashes siguientes corresponden a bytes de los archivos fuente, no a una prueba de corrección semántica ni a certificación remota. Las copias se presentan como UTF-8 con saltos de línea LF y separadores de anexos; las huellas corresponden a los bytes originales, antes de esa normalización de presentación. Las fuentes originales permanecen sin editar. Los enlaces relativos internos de esas copias se conservan como procedencia; el contenido completo de los entregables CHAT2 enumerados está dentro de este mismo archivo.

**Importante para el agente:** los anexos contienen instrucciones y comandos de fases anteriores, incluidos prompts ya cumplidos y plantillas CH-01. Son material de archivo. La tarea actual no es ejecutar esos comandos, regenerar el trabajo ni solicitar otra vez aprobaciones antiguas. Antes de cualquier acción nueva aplicar la síntesis, la evidencia vigente y el encargo de Daniel.

| Anexo | Fuente completa | Bytes | SHA256 de origen |
| --- | --- | ---: | --- |
| 01 | [Auditoría consolidada Magic → real](#fuente-01) | 145890 | `fce7bb8f38367f3f27c730125dee8191f0d5372434ba265b24204e248aa5d146` |
| 02 | [Maestro de producto CHAT2-01/02/03](#fuente-02) | 112271 | `36ea678537beb9143c77dfd6e70966db4cbc9e436741789df801e6753005f1df` |
| 03 | [Informe de capa de integración](#fuente-03) | 5700 | `b857513c4bfe4903ca4d7fe4d3f8a4022861eec7e7e7fc87638dfe2d97e8cdb2` |
| 04 | [Estado de implementación A01–A19](#fuente-04) | 5899 | `ccf2e72e1a35fc533375c05e314d6b8f5e13ddabfc911d95fdd231128140f1f6` |
| 05 | [Referencia completa de puertos](#fuente-05) | 22933 | `8d63a86e49d57ef7aba786096ab856e4f43d85c9f1128452c19862f8641ff6f2` |
| 06 | [Referencia de modelos de vista](#fuente-06) | 9088 | `c0d249afdafaf4ebfbcb382ac099010d0dbd718c7e130a70c416312cff292890` |
| 07 | [Matriz de capabilities del contrato](#fuente-07) | 10232 | `eb805a2c49e5cb97f020803be3a33fc680f5d0da2615cf71a5bd7fcc9fef9ca0` |
| 08 | [Funciones bloqueadas](#fuente-08) | 8159 | `8744bc7de1b21ea94f90ef48427ca5e847e0f4ed2aebffda9dc68520c4a5cb8d` |
| 09 | [Contrato por pantalla para Lovable](#fuente-09) | 11153 | `1436dc7027c5677dcc737ca8c2d445c13696afdbe7eff86163f798421afd675a` |
| 10 | [Informe de host bindings](#fuente-10) | 6157 | `05c7ed9c8c4340f375824665e7315e55e781d2bcb1fbdd360ad37f52e0fd8307` |
| 11 | [Composición del host](#fuente-11) | 7055 | `71a0db4f7980a39c48386d2ee997bfe45d142e525ec8c35fc3dc59934e8b3c3a` |
| 12 | [Matriz de bindings](#fuente-12) | 10030 | `e14f5d2f7926fcf75c3a20b1c565ccb4af20430c1f085267bc007089a28901d9` |
| 13 | [Capabilities reales de bindings](#fuente-13) | 18754 | `84f129491085bcb617380f06a74f600a7afb2ee034029489fc20e63a9adcf920` |
| 14 | [Entrega de bindings a Lovable](#fuente-14) | 3574 | `a3b3bcaf3dcb2a76bbcdc5954d257d4b1a0321221d724859b7bf2a575007c059` |
| 15 | [Certificación runtime actualizada](#fuente-15) | 6669 | `e6a9b744e21579bee9f1e52d79b650e17390b5e14abbad635a9727add993f601` |
| 16 | [Corrección D01 y recertificación](#fuente-16) | 13028 | `a65570e42829ea4c98deeb49853ffb9f97fa367c73ca0aa35e2fe7a14e46afe0` |
| 17 | [CH-01 F1: binding de autorización a artefactos](#fuente-17) | 4372 | `cad562b39a700c2be1709ab43d83812e7d72312c25bc1a08c310e45e8feccd21` |
| 18 | [CH-01 actualización F1](#fuente-18) | 4170 | `f9e127a129ce6894f075bf457295e4895b1e1599404f96376048890707b3c7ff` |
| 19 | [CH-01 preflight de lectura](#fuente-19) | 3605 | `ccb820660e86e10471098350391b5d23037f0f96fdc1855767eeebf8999a9245` |
| 20 | [CH-01 registro de intento abortado](#fuente-20) | 405 | `2796a6106554a613819fbb5749dad0a0fc39da2812d1cb43e219f3240fc7435e` |
| 21 | [Plan visual anterior de agosto](#fuente-21) | 34285 | `1eca23ec6e95d2049563243586e8994b9454679f9ded777c77b4b43512c87846` |
| 22 | [Prompt original: contract layer](#fuente-22) | 10407 | `296f6681e864b882574020d99e4a41dd43036ef7d8f22858f9fab85ec1c782f6` |
| 23 | [Prompt original: real host binding kit](#fuente-23) | 10355 | `7ba83fceddec7d34cdfaf673b7b30fde10ef0e2cc6a6bcde46e75004e1b51982` |
| 24 | [Prompt original: runtime certification](#fuente-24) | 11061 | `7b144c9022d0f48bfec1b4eb7036351d87d7459f217c167ba6c5e8db4bd91b6f` |
| 25 | [Prompt original: D01 fix y recertificación](#fuente-25) | 12462 | `ff2a8c35ed542ecedf665893bfb128ad6e3cd031aa3f3bf3bf6f4fa71a8e3a69` |

### 17.1 Inventario de implementación CHAT2 observado

Se localizaron **27 archivos** en los ocho scopes técnicos de integración/test/runtime indicados; se inventarían sin ejecutarlos. No se incluye el código completo dentro del macrodocumento: el repositorio conserva la implementación.

| Archivo | Bytes | SHA256 observado |
| --- | ---: | --- |
| `scripts/chat2-runtime-cert/providerProbe.mjs` | 1574 | `79e5efa86a717c4b220f5547567688b5b69a51da28f5610be1181e5574923462` |
| `scripts/chat2-runtime-cert/runtimeHarness.mjs` | 4897 | `6cd234e0542e84ca25bbb527f235c86a40e067f2c5f0a379d2c22fc2e3acb18f` |
| `src/adapters/chat2/index.js` | 196 | `438743308557eeb4e6ab9a77ac8d1b221671693a301e194f2e785311a92f8f8b` |
| `src/adapters/chat2/ports.js` | 15850 | `3c878ce3b298a71bd57928e7a22a0a6e9530979b90808aad18286ffed87069c8` |
| `src/bridges/chat2/authBridge.js` | 3723 | `84080391fb842fd87e8d656c2f13c6ea971032ddcec7433598398ee85aa8db40` |
| `src/bridges/chat2/pwaBridge.js` | 791 | `cc1d86218adf912e98d510f5f6669f53d935bc36a84cd1e266580729b551d1e4` |
| `src/bridges/chat2/themeBridge.js` | 459 | `478509cfebe0096de701b8119450a6de0dd6aab68411f4d320673395b35d51da` |
| `src/contracts/chat2/catalog.js` | 13874 | `96edb14e4202cbebb4bad4d0b63dddcac75144299df8335933d7f3a147c6551b` |
| `src/contracts/chat2/result.js` | 3034 | `592e665aeae4a2ad67ad5a34add2a440c27aac638ce0193229461d6a985aad6f` |
| `src/controllers/chat2/resources.js` | 2611 | `28e35272eefaf07f759ec01984b851cdbc766fcc84df8ba4b35b43a5e9cad713` |
| `src/integration/chat2/createHostBindings.js` | 5671 | `28c311d9593cd6f9c1993c27726f2eaf0241736320efc256910ead43c9b15682` |
| `src/integration/chat2/index.js` | 67 | `0d5eec4b88788eae8ed084694435d9e1b688a1e0f89cb63625387a36eefe4c93` |
| `src/integration/chat2/realServices.js` | 2035 | `f59a122bb9631dc6cf03a4f3ea95bfd2de26fb0b7ef03813fdfbc22c8e2709ff` |
| `src/viewmodels/chat2/models.js` | 9118 | `ffa7596bc8aec53ce6c5b4352898856e0cb543a81a045c2326287841a41fc094` |
| `tests/chat2/contracts/architecture.test.js` | 3986 | `061a4030ca46339fe0bd3f36b7678de5ca32afdd5d3b93590efa875c6135fc63` |
| `tests/chat2/contracts/fixtures.js` | 4093 | `c8c97f6cf6e320f6bd5db2bee91121c72aeab23fd9b74c6cb1a698e300832be4` |
| `tests/chat2/contracts/models.test.js` | 3452 | `2b32ab4e096177463e187fecb3728649e86872788cd2e647db11c36614aeab30` |
| `tests/chat2/contracts/ports.test.js` | 19001 | `9e713edafc5ca52e3aef3bebae2a0382c9f2eec2ab06ca6411dc02c2406af398` |
| `tests/chat2/contracts/resources.test.js` | 3334 | `a0d3fa39e89eefe3e62e9d865e45adcf06f9d3881451250ea3df92a842d6b029` |
| `tests/chat2/integration/architecture.test.js` | 5031 | `c6ac224bd4055ff8a116d4b92ac04d8a95022911b21b2506cc88b639ee6dd9ff` |
| `tests/chat2/integration/authReady.test.js` | 4369 | `2cd76a4cecbab7b799658f0873feb4faf87ce9439b877b25571360d8353c30e1` |
| `tests/chat2/integration/bindings.test.js` | 8910 | `d0e36f48434a2a245ea8203c9df88ede07783e283b0dbdb7998d95e57007f7c0` |
| `tests/chat2/integration/bridges.test.js` | 3891 | `93188acc33e878149989a3492f80829c5321d9513e25818ff739c23cdd4508d0` |
| `tests/chat2/integration/fixtures.js` | 2786 | `ad2747863027b9c26b8e9519f1cbeeaf01d327cc520cb33f22cadd68eb7b258d` |
| `tests/chat2/integration/lifecycle.test.js` | 8110 | `6aa65ad15163e98b13b2c39e446fb58e9c2444b5b8ee5b5bd42f5085b5f00d7e` |
| `tests/chat2/integration/realServices.test.js` | 2317 | `7cd250f715185a535fb6102a3071667c102270215b4d4134430f27d1685012df` |
| `tests/chat2/runtime/realGraph.test.mjs` | 14472 | `6178f92e8f642b091377783d9a472ee08bd3bd31036202c3c8ed0b7a3c21c003` |

### 17.2 Rutas originales de las fuentes incorporadas

- **01. Auditoría consolidada Magic → real**: `C:\Users\Lenovo\Desktop\CHATACTIVO_CHAT2_CONTEXTO_COMPLETO_PARA_CHATGPT.md`. Última modificación observada UTC: `2026-10-20T00:43:53.347832+00:00`.
- **02. Maestro de producto CHAT2-01/02/03**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHATACTIVO_CHAT2_01_MASTER_PRODUCT_FLOW_AUDIT.md`. Última modificación observada UTC: `2026-10-19T21:26:36.638367+00:00`.
- **03. Informe de capa de integración**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_INTEGRATION_LAYER_REPORT.md`. Última modificación observada UTC: `2026-10-20T01:19:06.674360+00:00`.
- **04. Estado de implementación A01–A19**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_A01_A19_IMPLEMENTATION_STATUS.md`. Última modificación observada UTC: `2026-10-20T01:17:01.261303+00:00`.
- **05. Referencia completa de puertos**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_FRONTEND_PORTS_REFERENCE.md`. Última modificación observada UTC: `2026-10-20T01:17:01.266491+00:00`.
- **06. Referencia de modelos de vista**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_VIEW_MODEL_REFERENCE.md`. Última modificación observada UTC: `2026-10-20T01:17:01.275724+00:00`.
- **07. Matriz de capabilities del contrato**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_CAPABILITY_MATRIX.md`. Última modificación observada UTC: `2026-10-20T01:17:01.278725+00:00`.
- **08. Funciones bloqueadas**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_BLOCKED_FUNCTIONS.md`. Última modificación observada UTC: `2026-10-20T01:17:01.282694+00:00`.
- **09. Contrato por pantalla para Lovable**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_LOVABLE_CALLBACK_CONTRACT.md`. Última modificación observada UTC: `2026-10-20T01:17:01.280235+00:00`.
- **10. Informe de host bindings**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_HOST_BINDING_REPORT.md`. Última modificación observada UTC: `2026-10-20T01:57:29.600661+00:00`.
- **11. Composición del host**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_HOST_COMPOSITION_REFERENCE.md`. Última modificación observada UTC: `2026-10-20T01:55:13.878702+00:00`.
- **12. Matriz de bindings**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_HOST_BINDING_MATRIX.md`. Última modificación observada UTC: `2026-10-20T01:55:13.820138+00:00`.
- **13. Capabilities reales de bindings**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md`. Última modificación observada UTC: `2026-10-20T01:55:13.869724+00:00`.
- **14. Entrega de bindings a Lovable**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_LOVABLE_BINDING_HANDOFF.md`. Última modificación observada UTC: `2026-10-20T01:55:13.879700+00:00`.
- **15. Certificación runtime actualizada**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION.md`. Última modificación observada UTC: `2026-10-20T02:25:20.913333+00:00`.
- **16. Corrección D01 y recertificación**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md`. Última modificación observada UTC: `2026-10-20T02:25:56.538993+00:00`.
- **17. CH-01 F1: binding de autorización a artefactos**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CH01_A5_2_F1_AUTHORIZATION_BINDING_REPORT.md`. Última modificación observada UTC: `2026-10-20T15:26:09.850226+00:00`.
- **18. CH-01 actualización F1**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md`. Última modificación observada UTC: `2026-10-20T14:57:29.000960+00:00`.
- **19. CH-01 preflight de lectura**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CH01_A52_WINDOW_PREFLIGHT_REPORT.json`. Última modificación observada UTC: `2026-10-20T15:25:26.350029+00:00`.
- **20. CH-01 registro de intento abortado**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\CH01_A5_2_STEP2_APPLY_EXECUTION_REPORT.json`. Última modificación observada UTC: `2026-10-20T14:57:08.544761+00:00`.
- **21. Plan visual anterior de agosto**: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\documentacion_md\CHACTIVO_VISUAL_MASTER_PLAN_2026.md`. Última modificación observada UTC: `2026-09-28T02:35:22.386691+00:00`.
- **22. Prompt original: contract layer**: `C:\Users\Lenovo\.codex\attachments\4d4a1856-9ee9-475a-978a-0f059460a0d2\Texto pegado.txt`. Última modificación observada UTC: `2026-10-20T00:57:54.903262+00:00`.
- **23. Prompt original: real host binding kit**: `C:\Users\Lenovo\.codex\attachments\54ff6986-3554-4bea-a1b3-21b76d14b00c\Texto pegado.txt`. Última modificación observada UTC: `2026-10-20T01:38:26.948251+00:00`.
- **24. Prompt original: runtime certification**: `C:\Users\Lenovo\.codex\attachments\8205b527-105f-43e4-a92b-ed5d73841d73\Texto pegado.txt`. Última modificación observada UTC: `2026-10-20T02:07:22.957050+00:00`.
- **25. Prompt original: D01 fix y recertificación**: `C:\Users\Lenovo\.codex\attachments\c4a06e06-19ef-455c-9936-b1165dcecb21\Texto pegado.txt`. Última modificación observada UTC: `2026-10-20T02:18:30.694299+00:00`.


### 17.3 Comprobaciones de esta recuperación

Se comprobó la preservación íntegra del contenido de las 25 fuentes incorporadas y que no cambiaron durante su ensamblaje. Se verificaron los 174 IDs I001–I174, los 19 adapters A01–A19, los 12 bloqueos B01–B12, los 15 escenarios T01–T15 y los 101 callbacks distintos de la matriz. El ZIP conserva el hash aprobado y contiene 133 archivos.

Se inventariaron 27 archivos técnicos CHAT2. Durante el ensamblaje documental se compararon 465 archivos existentes de código/CH-01/configuración dentro del conjunto observado: sin cambios. Esta comparación corresponde al intervalo de ensamblaje, no certifica todo el historial previo ni otros procesos posteriores. El alcance de escritura de esta recuperación es este nuevo Markdown y su copia idéntica en el Escritorio; las fuentes originales no se editaron.

No se encontraron patrones de JWT, claves privadas, claves API OpenAI o URLs PostgreSQL con contraseña entre las fuentes incorporadas. No se leyeron archivos .env. Se verificó el cierre de bloques de código y los 25 delimitadores/anclas de anexos. Estas comprobaciones son documentales; no son tests de producto ni una auditoría remota de seguridad.


---

<a id="fuente-01"></a>

# Anexo 01 — Auditoría consolidada Magic → real

> **Límite de esta copia:** AUDITORÍA HISTÓRICA: tablas completas; adapters propuestos en ese snapshot, luego implementados parcialmente por las fases siguientes.
> SHA256 origen: `fce7bb8f38367f3f27c730125dee8191f0d5372434ba265b24204e248aa5d146`.

<!-- BEGIN_ARCHIVED_SOURCE_01 -->
# CHATACTIVO 2 / CHAT2 — Informe único de contexto para ChatGPT

Este documento consolida los ocho informes de la auditoría Magic Patterns → Chatactivo real. Contiene el contexto de producto y arquitectura, hallazgos, rutas, componentes, contratos de datos, 174 interacciones, mocks, límites de edición, plan de archivos y brief de Lovable. Se eliminaron las tablas duplicadas y las advertencias repetidas; las decisiones y dependencias se conservan aquí.

**Estado heredado de la auditoría:** `CHAT2_MAGIC_TO_REAL_INTEGRATION_AUDIT_PARTIAL`. No corresponde emitir `READY_FOR_CONTROLLED_LOVABLE_FRONTEND_BUILD`.

**Fecha del análisis original:** 19-10-2026, America/Santiago. Snapshot final registrado: `2026-10-20T00:33:09.504372+00:00` (19-10-2026, 21:33:09 de Chile). Esta consolidación documental **no reaudita ni actualiza el repositorio**: cualquier avance posterior de CH-01 debe contrastarse antes de tomar decisiones de implementación. Los bloqueos son el estado observado en ese snapshot, no una afirmación sobre el backend actual.

**Pedido original del propietario:** auditar en modo de solo lectura el ZIP aprobado frente a la aplicación real, evitar reemplazar o duplicar funcionalidad existente y entregar una arquitectura de integración y un brief preciso para Lovable. No se pidió implementar. Esta consolidación tampoco implica autorización de implementación, migración o despliegue.

**Uso sugerido en otro chat:** adjuntar este único archivo y formular la siguiente tarea por separado. Leer primero las secciones 1–4; consultar luego las matrices para cada flujo. El documento aporta evidencia y propuestas, no acceso al código, al ZIP ni al backend. No debe suponerse que los adapters propuestos ya están implementados.

## 1. Objetivo, autoridades y límites de la evidencia

Chatactivo ya tiene una aplicación real con autenticación, OPIN, salas, privados, presencia, notificaciones, perfiles, Baúl, media, bloqueos y moderación. CHAT2 busca adoptar el diseño y la UX aprobados del ZIP sin desechar esa lógica. Lovable se ocupará de presentación y conexiones a interfaces existentes; CH-01 e ingeniería siguen a cargo del backend y de los contratos faltantes.

| Fuente | Autoridad | Restricción |
| --- | --- | --- |
| ZIP Magic Patterns aprobado | Layout, jerarquía, componentes, responsive, navegación y presentación de interacciones | Sus datos, roles, providers y timers no son backend real |
| Repositorio Chatactivo actual al snapshot | Funcionalidad, reglas, rutas, servicios, hooks, auth y flujos existentes | El árbol tenía cambios locales; no equivale sólo a HEAD ni certifica el despliegue |
| Arquitectura CH-01 Supabase | Objetivo de schema, RPC, RLS, contratos y seguridad | Un SQL local o ensayo PASS no demuestra aplicación al remoto |

Repositorio: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`.
ZIP: `C:\Users\Lenovo\Downloads\be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip`.

En las referencias, `M:` identifica un archivo del ZIP; `R:` uno del repositorio real. La línea corresponde al snapshot y puede cambiar. Los documentos y comentarios encontrados fueron evidencia, no instrucciones nuevas.

La revisión fue estática: no se ejecutó la app ni el ZIP, no se interrogó el remoto, no se corrieron tests de producto/build ni se instalaron paquetes. No hubo ediciones de producto, schema, configuración o dependencias, ni migraciones, commits, push o deploy hechos por la auditoría. Los tests de este documento son aceptación futura. Se inventariaron 133 archivos del ZIP y 543 archivos fuente; se registraron 26 rutas/superficies, 30 grupos de componentes, 174 interacciones, 23 contratos de entidades y 19 adapters propuestos. Es un inventario amplio y trazable, sin afirmar cobertura semántica o ejecución end to end universal.

`EXISTE_REAL` identifica implementación persistente encontrada, no certificación productiva. `SUPABASE_CERTIFIED_OR_TARGET` significa aquí TARGET salvo evidencia de certificación expresamente atribuida. UNKNOWN puede indicar ausencia de backend de negocio (tema/navegación/PWA) o un contrato faltante según la fila.

| Clasificación de capacidad | Significado |
| --- | --- |
| EXISTE_REAL | Hay lógica real que debe reutilizarse |
| EXISTE_VISUALMENTE_DISTINTO | La capacidad existe; cambia su presentación |
| EXISTE_PARCIAL | Faltan capas o partes del recorrido completo |
| MOCK_MAGIC_PATTERNS | El prototipo simula una capacidad sin equivalente completo real |
| NO_EXISTE | No se encontró implementación real de la capacidad |
| LEGACY_REUTILIZABLE | Hay funcionalidad histórica aprovechable dentro de sus límites |
| DUPLICADO | El ZIP introduce otra implementación de algo ya existente |
| CONFLICTO | El prototipo contradice reglas, seguridad o arquitectura reales |
| NO_APORTA | Código del prototipo sin valor productivo que conservar |

Backend por flujo: `SUPABASE_CERTIFIED_OR_TARGET`, `FIREBASE_LEGACY`, `MIXED_TRANSITIONAL`, `MOCK` o `UNKNOWN`. No conectar nueva lógica CHAT2 a Firebase para eludir una migración pendiente.

## 2. Hallazgos que explican el veredicto

- **OPIN mantiene Firebase forzado:** el selector Supabase devuelve false, mientras el perfil público consulta OPIN Supabase y el composer combina Storage Supabase con posts Firebase. Antes de conectar CHAT2 hay que resolver corpus, identidad y lectura/escritura coherentes.
- **Privados y consentimiento:** existe persistencia real, RPC, receipts y typing. Sin embargo, `get_or_create_direct_conversation` puede crear miembros sin exigir una solicitud aceptada. La promesa Magic de aceptar antes de conversar requiere una garantía servidor.
- **Rutas y política de acceso:** Magic protege OPIN/salas con autenticación; la app real conserva superficies públicas, invitados, alias SEO y un catálogo centralizado. Un reskin no decide esas reglas ni abre salas fixture.
- **CH-01 es baseline móvil:** se releeyeron los archivos afectados. El PRE exacto mostró contratos faltantes; el POST apareció por un ensayo PostgreSQL local, conservando metadatos de PRE. No es certificación remota.
- **Datos y acciones visualmente parecidos tienen semánticas distintas:** Esencias no es OPIN; favorito de perfil no es favorito de conversación; follow de publicación no es follow de autor; interés Baúl no es una reacción; verificación de actividad no es verificación de identidad.
- **Hay funcionalidades nuevas sin backend completo:** álbum y likes de fotos, comentarios privados recibidos de perfil, follow de persona, save de OPIN, listas/cancelación/expiración de solicitudes, sesiones por dispositivo, eliminación diferida, privacidad granular y push Supabase. No habilitarlas con estado local.
- **También hay placeholders en el repositorio real:** un componente existente o un servicio que devuelve cero/array vacío no prueba que el recorrido esté implementado. Deben exponerse capabilities reales y errores.

La arquitectura recomendada es: **providers/guards reales → controlador o contenedor de ingeniería → puerto aprobado y mapper puro → vista CHAT2 con props/callbacks → servicio real → backend CH-01**. Conservar una sola instancia de sesión, infraestructura de privado, heartbeat y registro de notificaciones.

## 3. Bloqueos y decisiones pendientes

| ID | Nivel | Bloqueo | Evidencia | Responsable / resolución |
| --- | --- | --- | --- | --- |
| B01 | CRÍTICO | Contrato Step2 remoto aún no certificado | pre_step2 exacto muestra RPC/membresías/receipts/columns/publicaciones ausentes | CH-01 aplica/reconcilia sólo con su proceso; certifica auth, RLS, RPC, storage, realtime sobre proyecto destino; fixture no sustituye remoto |
| B02 | CRÍTICO | OPIN Firebase forzado y corpus separado | config/supabase.isSupabaseOpinEnabled() retorna false; getter público llama Supabase directo; OPIN photo mixed | CH-01 resuelve identidad/corpus/cutover/media y contrato read/write único; Lovable no usa Firebase nuevo |
| B03 | CRÍTICO | Privado sólo después de aceptar no está garantizado | get_or_create_direct_conversation crea membresías sin verificar request accepted; ProfileViewPage abre directo | Ingeniería certifica consentimiento a nivel servidor, permisos y races; no basta ocultar botón |
| B04 | CRÍTICO | Rutas públicas/guests y catálogo de salas contradicen target | Magic RequireAuth para OPIN/salas; real rutas públicas + canAccessRoom centraliza sala principal | Decisión explícita producto/ingeniería, conservar SEO/aliases y guards; no abrir salas fixtures ni cambiar política en reskin |
| B05 | ALTO | Registro Magic no satisface contrato real | SupabaseAuthProvider.register requiere profileRole y age; Magic Register no pide profileRole y Session.register ignora birth/password | Resolver campo/UX y metadatos, versión de política, confirmación email; no inventar rol desde moderator prop |
| B06 | ALTO | Solicitudes expiración/cancelar/reenviar/lista ambas direcciones | No API cancel/lista enviada; schema sin expires_at/expired; notificación de rechazo depende generación (040 no la inserta) | Backend de solicitudes, permisos, cooldown y transición de estados; luego Lovable muestra capacidades disponibles |
| B07 | ALTO | Follow/save y social de perfil no completos | Follow legacy post IDs vs tabla personas; saves sólo SQL; álbum/likes/profile-comment no persistentes | Ingeniería entrega puertos semánticos; no aliases entre favoritos, follows, interests, notes |
| B08 | ALTO | Privacidad y baja cuenta prometen enforcement inexistente | Preferences en JSON no prueba RLS; cuenta deletionDate local; no sesiones ni selfie | Backend de privacy, ciclo borrado/reauth/jobs, sesiones, evidencia de identidad; texto de producto debe ajustarse al contrato real |
| B09 | ALTO | Recovery callback y falso éxito | resetPassword redirect /reset-password no está registrado; providers retornan false/{error} sin lanzar | Ingeniería registra callback seguro y sesión recovery; fachada normaliza resultados sin ocultar fallos |
| B10 | ALTO | Reportes target y media no encajan | reports sólo FK user/messages; targetId genérico puede ir como usuario; evidencia attach flag, HEIC/progreso falsos | Ingeniería define IDs de contenido/evidencia; façade tipada sin FK errónea; media real con paths y formatos |
| B11 | ALTO | Admin y verificación semánticamente distintos | Magic moderator; real AdminPage admin; verified significa actividad, no selfie | Matriz permisos servidor por capacidad y contrato de verificación; preservar admin existente |
| B12 | MEDIO | Tema dark nuevo vs arranque claro real | Magic dos paletas; ThemeContext DARK_MODE_ENABLED=false y bootstrap fuerzan claro | Ingeniería resuelve preferencia/default en única fuente; Lovable implementa ambas paletas sin segundo provider |

## 4. CH-01: preestado, ensayo local y cambios concurrentes

Se releyeron `CH01_A52_PRE_STEP2_MANIFEST.json`, `CH01_A52_STEP2_DELTA_CLASSIFICATION.md` y las áreas de servicios/SQL que consumen privados, notificaciones, perfiles y chat. El informe STEP2_PREFLIGHT_CONTINUATION decía que faltaba el manifiesto; es evidencia histórica, **no descripción actual**.

La captura exacta actual tiene id `CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE`, fase `pre_step2`, projectRef `uvggszuvxdrdbaaedqyr`, capturedAt `2026-10-19T23:37:16.84039+00:00`. Sus 93 objetos (traffic separado) y la clasificación delta corresponden al preestado: `CREATED` en esa clasificación significa objeto a crear por Step2, no ya desplegado. El exacto `is_conversation_member(uuid,uuid)` figura `exists:false`; no heredar el antiguo “PRESENT” de OpenAPI sin firma. La captura sí observa RLS enabled=true en las siete tablas existentes del conjunto (receipts ausente); esto actualiza la anterior limitación de no observar RLS. No prueba eficacia de todas las policies ni éxito de flujos.

Faltan en el preestado private_message_receipts, RPC de privados, campos messages/media, profiles privilege/visibility, conversations metadata y miembros left_at/muted; publicaciones de room_presence/notifications/reactions/receipts ausentes. Especificaciones SQL `040` preparadas no son prueba de aplicación. No hay evidencia aportada aquí de postestado certificado ni de que CH-01 haya resuelto cutover OPIN.

Durante el cierre apareció `CH01_A52_POST_STEP2_MANIFEST.json`. Su procedencia verificable en `scripts/ch01-a52-step2-run.mjs:83` es `capture(a52_migrated)` de un clúster PostgreSQL local descartable, creado por `scripts/ch01-a52-step2-rehearsal.mjs` en `127.0.0.1`. El archivo mantiene id de PRE, `capturePhase: pre_step2` y el projectRef remoto: esos metadatos no convierten el ensayo en captura remota. Se registra como **LOCAL_REHEARSAL**, no certificación de Step2 productivo. El clon declara tipos reconstruidos desde OpenAPI/contrato local y cuerpo deducido de la función de un argumento; su fidelidad está limitada al inventario contrastado. No se ejecutó el ensayo en esta auditoría.

También se releyó la modificación de `040`: la sobrecarga `is_conversation_member(uuid,uuid)` elimina DEFAULT para evitar ambigüedad con la versión de un argumento; sus llamadas pasan actor explícito. Esto no agrega consentimiento obligatorio previo para crear privado. La rama rechazo de `respond_private_request` retorna tras actualizar status y no inserta notificación de rechazo. Se releyó además `scripts/ch01-a52-reconciliation-delta.mjs`: declara preservados los grants de `messages` y no revoca ACL de `private_messages`; no deducir un modelo universal de escritura sólo por RPC. El cliente debe mantener su fachada actual y CH-01 validar los permisos reales.

El contrato reconciliado propuesto para el remoto conserva `private_requests.from_user_id/to_user_id` y `notifications.message/resource_type/resource_id/is_read`; no copiar requester_id/recipient_id y content/entity/read_at de migraciones iniciales como si fueran el contrato desplegado. Ingeniería CH-01 debe conciliar sus servicios sistema/privados con esa generación.

Si backend vuelve a cambiar después de este snapshot, invalidar sólo las filas/puertos afectados y releer archivos, no reemplazar/resetear trabajo ajeno.

### Integridad del snapshot

- HEAD inicial/final: `4634076a547962c3584cf1a09f1ac8c967cacffd` / `4634076a547962c3584cf1a09f1ac8c967cacffd`. El árbol ya contenía muchas modificaciones y archivos sin seguimiento antes de la auditoría; se auditó su contenido actual, no sólo HEAD.
- ZIP 133 archivos, SHA256 `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730`; sin modificación. Extracción temporal fuera del repo. Entregables en `C:\Users\Lenovo\Desktop\CHATACTIVO_CHAT2_AUDIT_2026-10-19`; ningún informe se escribió en el working tree.
- Auditoría: producto/schema/config/deps editados=0; instalaciones=0; requests remotos=0; migraciones aplicadas=0; commit/push/deploy=0. Sólo se generaron informes/scripts de análisis externos. No se ejecutaron tests/build con posibles caches en el árbol de CH-01.
- Hashes inicial/final en evidence; 9 archivos variaron durante la observación. Se considera **MOVING_BASELINE**. No se intervinieron esos cambios.


| Archivo concurrente | SHA inicial | SHA final |
| --- | --- | --- |
| CH01_A52_POST_STEP2_MANIFEST.json | NUEVO | e907f435ad048f7cd6b0d3c78929cc071d124220d1fa42d8075d37e83cfca0de |
| CH01_A52_PRE_STEP2_MANIFEST.json | 777065ff3b914c571eba38bd486c4da0122e030ac4a7b11f3b2b06943a82958c | 8032551f136e9c565023488455f0fc9b54f4eb918d6e70006ceea3cdeb00f75a |
| CH01_A52_STEP2_DELTA_CLASSIFICATION.md | cf9cbac6073a11e3c443676c14d5963886677ce22b89028833edd3d76275b733 | 874ff873ca665d6363fca814c1525b2e68618c50f8b0d8d90c2b76544618d798 |
| scripts\ch01-a52-classify-delta.mjs | NUEVO | 1e7c93029ecfeef5fc211aaf6407a11d06406d8e0f1543628c2b1e8128b0c818 |
| scripts\ch01-a52-reconciliation-delta.mjs | b3fdfa6f9f758be49e3735ecece3cac4f0e71414486c4af4e4bf2bcd4650eeae | d107561644f5ae8a8ab983d9bd9bb310ea515c3a781159a38297dc3db503831a |
| scripts\ch01-a52-step2-rehearsal.mjs | NUEVO | e111e62084cec53a646f8f0baaf33ba9de68fb728f382432efc537b608a76f13 |
| scripts\ch01-a52-step2-run.mjs | NUEVO | 38acfcb4598c5d876f3f9c82c0a23638d5d2316bf7eeb3b672ec473b063798ec |
| supabase\migrations\202608270040_ch01_legacy_schema_reconciliation.sql | ff2b2f6ea3171ad8afa3af92c09dfc76280580e9808080fadfc4e95d6b3d4e22 | 6a9b64390588bcbe6c67ecebad1fe2b7860ec5081f087232cc02ca984fae48b6 |
| supabase\preflight\ch01_a52_pre_state_clone.sql | NUEVO | bfe9371ab42a4e384704c9d925f045e3941696db5575082334e3e7f80d5b2845 |

## 5. Rutas, acceso y compatibilidad

| Ruta Magic / destino | Fuente Magic | Ruta real | Componente real | Guard / autenticación | Fuente de datos | Servicio/hook | Dependencia Supabase target | Clasificación | Adapter / reutilización |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| / | `M:src/pages/Landing.tsx:1` | / + landings SEO | `R:src/pages/LandingPage.jsx:1` | Público; target redirige al autenticado | Contenido + asistente local | chactivoOnboardingAssistantService | Endpoint AI de producto no encontrado | EXISTE_VISUALMENTE_DISTINTO | A01 — Reskin del contenido; AI libre bloqueada |
| /entrar | `M:src/pages/auth/Login.tsx:1` | /auth | `R:src/pages/AuthPage.jsx:1` | Público; sesión hidratada | useAuth.login | AuthContext / SupabaseAuthProvider | Supabase Auth + profiles | EXISTE_VISUALMENTE_DISTINTO | A02 — Reusar login real; no SessionProvider |
| /crear-cuenta | `M:src/pages/auth/Register.tsx:1` | /auth (registro) | `R:src/pages/AuthPage.jsx:1` | Público; mayor de edad + política | useAuth.register | SupabaseAuthProvider | Auth.signUp; trigger profiles; user_preferences | EXISTE_PARCIAL | A02 — Reusar registro; mapear campos adicionales, confirmación email |
| /recuperar | `M:src/pages/auth/RecoverPassword.tsx:1` | Sin ruta dedicada | `R:src/services/supabaseAuthService.js:1` | Público; respuesta no enumerante | resetPassword(email) | supabaseAuthService | Auth.resetPasswordForEmail | LEGACY_REUTILIZABLE | A02 — Agregar presentación sobre servicio existente |
| /restablecer | `M:src/pages/auth/ResetPassword.tsx:1` | /reset-password referida por servicio, NO registrada | `R:src/services/supabaseAuthService.js:1` | Sesión de recovery válida; no query demo | updatePassword(newPassword) | supabaseAuthService | Auth.updateUser; redirect allowlist por ingeniería | CONFLICTO | A02 — Ingeniería debe resolver callback /reset-password antes de conectar |
| /legal → /legal/terminos; /legal/:slug | `M:src/pages/Legal.tsx:1` | /normas-comunidad + /faq; otros slugs sin ruta | `R:src/pages/CommunityPolicyPage.jsx:1` | Público | LEGAL_DOCS / política vigente | communityPolicyGuard | Ninguna para lectura; consentimiento versionado pendiente | EXISTE_PARCIAL | A03 — Plantilla Magic; texto legal requiere validación del dueño |
| /ahora | `M:src/pages/Ahora.tsx:1` | /home, /inicio, /lobby | `R:src/pages/LobbyPage.jsx:1` | HomeRoute → resolveProtectedRoute; target autenticado | Agregación de inbox, esencias, Baúl, OPIN | socialService; esenciasService; tarjetaService; opinService | notifications; conversations; esencias; baul_cards; OPIN legacy | EXISTE_PARCIAL | A04 — Componer selectores existentes; sin motor de recomendaciones nuevo |
| /opin | `M:src/pages/OpinFeed.tsx:1` | /opin | `R:src/pages/OpinFeedPage.jsx:1` | Actual público; target RequireAuth: conflicto | opinService (Firebase forzado) | getOpinFeed; getMyOpinPosts | opin_posts/comments/likes/reactions target CH-01 aún no activo | CONFLICTO | A05 — Preservar lógica; nuevo wiring espera migración OPIN |
| /opin/:opinId | `M:src/pages/OpinDetail.tsx:1` | Modal OpinCommentsModal; /opin/new?edit=... | `R:src/components/opin/OpinCommentsModal.jsx:1` | Target autenticado; autor para mutaciones | getOpinPostById; getPostComments | opinService | opin_comments; bloqueos; moderación | EXISTE_VISUALMENTE_DISTINTO | A05 — Convertir modal a detalle; /opin/new reservado, no tratar como ID |
| /chat → /chat/salas | `M:src/pages/Chat.tsx:1` | /chat es aviso noindex | `R:src/App.jsx:1` | Target RequireAuth; actual chat público | Catálogo permitido + presencia | roomsData/canAccessRoom (src/config/rooms.js); presenceService | rooms.is_active/is_public; room_presence | CONFLICTO | A06 — Cambio de router por ingeniería; preservar URLs SEO |
| /chat/salas; /chat/salas/:threadId | `M:src/components/chat/RoomThread.tsx:1` | /chat/:roomId; /chat/principal | `R:src/pages/ChatPage.jsx:1` | Sin PrivateRoute; gates internos de invitado/edad/política | chatService → supabaseChatService según selector | sendMessage; subscribeToRoomMessages; presenceService | messages; reactions; room_presence; Storage; RLS | EXISTE_VISUALMENTE_DISTINTO | A06 — Mantener efectos, validación, dedup clientId y cleanup |
| /chat/privados; /chat/privados/:threadId | `M:src/components/chat/PrivateThread.tsx:1` | GlobalPrivateChatWindow; PrivateChatsQuickAccess | `R:src/components/chat/PrivateChatWindowV2.jsx:1` | useAuth + PrivateChatContext + membresía RPC/RLS | socialService → supabasePrivateChatService | subscribeToPrivateInbox; sendRichPrivateChatMessage | conversations; members; private_messages; receipts; typing | EXISTE_VISUALMENTE_DISTINTO | A07 — Una sola instancia del hilo; consentimiento target aún bloqueado |
| /chat/solicitudes; /chat/solicitudes/:threadId | `M:src/components/chat/RequestsList.tsx:1` | NotificationBell + PrivateChatInviteToast + request modal | `R:src/components/chat/PrivateChatRequestModal.jsx:1` | Actor real; receptor para aceptar/rechazar | sendPrivateChatRequest; respondToPrivateChatRequest | socialService; notification registry | private_requests + RPC send/respond + notifications | EXISTE_PARCIAL | A08 — Listar ambos sentidos falta fachada; expiración/cancelar no asumidos |
| /personas | `M:src/pages/Personas.tsx:1` | /baul + descubrimiento en lobby/chat | `R:src/components/baul/BaulSection.jsx:1` | Actual Baúl accesible; target autenticado | tarjetaService + userService + blocks | obtenerTarjetasRecientes; searchUsers | baul_cards/profiles/room_presence/baul_likes/matches | EXISTE_PARCIAL | A09 — Reusar Baúl como fuente, no people.ts ni directorio irrestricto |
| /u/:personId (incluye /u/me) | `M:src/pages/PublicProfile.tsx:1` | /profile/:userId | `R:src/pages/ProfileViewPage.jsx:1` | Actual público; target autenticado; owner para me | getPublicProfileExtended | userService; socialService | profiles + baul_cards; fotos/comentarios privados incompletos | EXISTE_PARCIAL | A10 — No exponer getUserProfile privado; resolver me a auth UUID |
| /perfil | `M:src/pages/OwnProfile.tsx:1` | /profile | `R:src/pages/ProfilePage.jsx:1` | PrivateRoute; no guests | useAuth.updateProfile; uploadProfilePhoto; getFavorites | SupabaseAuthProvider; photoUploadService; socialService | profiles; saved_profiles; avatars | EXISTE_VISUALMENTE_DISTINTO | A10 — Reusar edición/avatar/favoritos; galería extra pendiente |
| /notificaciones | `M:src/pages/Notifications.tsx:1` | Paneles y campana, sin ruta dedicada | `R:src/components/notifications/NotificationsPanel.jsx:1` | Dueño; sesión real | subscribeToNotifications; system notifications | socialService; systemNotificationsService | notifications; registro compartido de canales | EXISTE_VISUALMENTE_DISTINTO | A11 — Página sobre store único; no duplicar listeners |
| /ajustes; /ajustes/privacidad | `M:src/pages/Settings.tsx:1` | AjustesModal + perfil, sin rutas dedicadas | `R:src/components/lobby/AjustesModal.jsx:1` | Autenticado; cambios propios | updateThemeSetting; updateSupabasePreferences; updateProfile | ThemeContext; SupabaseAuthProvider; supabaseProfileService | user_preferences; profile_private_settings (sin fachada completa) | EXISTE_PARCIAL | A12 — Sólo campos soportados; no prometer privacidad que RLS no aplica |
| /ajustes/notificaciones | `M:src/pages/Settings.tsx:1` | NotificationInterestsMenu + PWA/push existentes | `R:src/components/notifications/NotificationInterestsMenu.jsx:1` | Dueño + permiso dispositivo real | pushNotificationService; preferences | systemNotificationsService; pushNotificationService | Supabase-first: canRequestPush=false; requestNotificationPermission→null | EXISTE_PARCIAL | A12 — Sin falso push ni email semanal inventado |
| /ajustes/bloqueados | `M:src/pages/Settings.tsx:1` | UserActionsModal y blockService | `R:src/services/blockService.js:1` | Actor = auth.uid; RLS | subscribeToBlockedUsers; unblockUser | blockService | blocks + realtime | EXISTE_VISUALMENTE_DISTINTO | A13 — Reusar bloqueo real; cascada de solicitudes requiere ingeniería |
| /ajustes/seguridad | `M:src/pages/Settings.tsx:1` | Verificación perfil; sin sesiones activas reales | `R:src/services/verificationService.js:1` | Dueño; recovery para contraseña | getUserVerificationStatus; resetPassword | verificationService; supabaseAuthService | RPC de verificación por conexión, no selfie; Auth | CONFLICTO | A14 — No equiparar verified con identidad por selfie |
| /ajustes/cuenta | `M:src/components/settings/DeleteAccountFlow.tsx:1` | Sin ciclo programado equivalente encontrado | `R:src/contexts/SupabaseAuthProvider.jsx:1` | Reautenticación y job backend pendientes | No API de eliminación diferida | No fachada certificada | Servidor de eliminación/anónimos/retención pendiente | MOCK_MAGIC_PATTERNS | A15 — Sólo presentación cerrada hasta contrato real |
| /cuenta-eliminada | `M:src/pages/SystemPages.tsx:1` | Sin equivalente de eliminación confirmada | `R:src/App.jsx:1` | Público; nunca confirmar sólo por URL | Estado de eliminación no implementado | Pendiente A15 | Backend eliminación ausente | MOCK_MAGIC_PATTERNS | A15 — No inferir resultado del logout |
| /admin | `M:src/pages/Admin.tsx:1` | /admin; /admin/tickets/:ticketId; /admin/cleanup | `R:src/pages/AdminPage.jsx:1` | PrivateRoute + guard interno AdminPage + RLS/RPC admin | reportService; sanctionsService; ticketService | Servicios reales; adminService tiene legacy | reports/moderation_actions/tickets/notifications | EXISTE_PARCIAL | A16 — Preservar admin existente; reskin separado tras resolver rol moderator |
| /sistema (internalGallery=true) | `M:src/pages/SystemGallery.tsx:1` | Sin ruta productiva equivalente | `R:src/components/ui/button.jsx:1` | Sólo desarrollo; no importar guard demo | Fixtures de diseño | Ninguno | MOCK | NO_APORTA | — — No publicar galería ni controles demo |
| *; sección/ID inválido | `M:src/pages/SystemPages.tsx:1` | * → /chat/principal | `R:src/App.jsx:1` | Respeta decisión de sesión; no fuga de datos | NotFound + BackLink | Router real | Ninguna para 404 | EXISTE_VISUALMENTE_DISTINTO | A17 — 404 y backlinks seguros sin romper alias históricos |

### Orden del router y alias

- Ingeniería registra `/chat/salas`, `/chat/privados` y `/chat/solicitudes` como rutas explícitas antes del legacy `/chat/:roomId`; no reemplazar todo con un parámetro genérico `:section`. Conservar `/chat/principal`, landings internacionales y sus reglas de acceso. La nueva lista no autoriza salas por existir en el ZIP o en seed SQL.
- Conservar `/opin/new` como ruta reservada; la nueva `/opin/:opinId` no debe interpretar `new` como post. Agregar alias `/auth`, `/profile`, `/profile/:userId`, `/home`, `/inicio`, `/lobby` mediante ingeniería, sin suplantar sus guards.
- `/u/me` es alias de perfil propio desde sesión hidratada; nunca enviar `me` a SQL ni convertir UID de Firebase a UUID por formato.
- `/reset-password` está referido por el servicio de recovery y no registrado en App.jsx. Ingeniería debe conciliar callback configurado, sesión válida y `/restablecer`; no copiar `?estado=expirado`.
- Magic expone `Legal` con slugs terminos/privacidad/cookies/normas/seguridad y páginas públicas de sistema. `/sistema` sólo existe con prop interna; dejar fuera de producto. `/cuenta-eliminada` no confirma borrado del servidor por visitar URL.
- No registrar rutas ni cambiar guards en esta fase. En la fase futura Lovable compone páginas; ingeniería es dueña del router y la decisión sobre acceso público/guests.

## 6. Componentes: qué reutilizar y quién conserva la lógica

| Magic src/components salvo indicación | Equivalente real | Responsabilidad semántica/visual | Recomendación | Lógica autoritativa | Adapter |
| --- | --- | --- | --- | --- | --- |
| layout/AppShell.tsx; navItems.ts; PageHeader.tsx | layout/Header.jsx; chat/ChatBottomNav.jsx; App.jsx | Shell, navegación responsive | REPLACE_PRESENTATION_ONLY | AuthProvider, PrivateChatProvider y rutas permanecen en raíz | A17 |
| auth/AuthLayout.tsx; FormAlert.tsx; pages/auth/* | auth/AuthLayout.jsx; AuthPage.jsx; auth/AuthModal.jsx | Formularios y alertas | KEEP_REAL_LOGIC_RESKIN_UI | login/register/logout; confirmación email; error real | A02 |
| landing/AIAdvisor.tsx | chat/ChactivoAssistantCard.jsx; services/chactivoOnboardingAssistantService.js | Asesor público | CREATE_ADAPTER | No reusar análisis de mensajes/admin como asesor público | A01 |
| landing/CapabilityList.tsx; AuthGateModal.tsx | auth/RegistrationRequiredModal.jsx; LandingPage.jsx | Atajos/gate visual | REUSE_MAGIC_PRESENTATIONAL_COMPONENT | Destinos permitidos y política guests por ingeniería | A02/A17 |
| opin/OPINCard.tsx | opin/OpinCard.jsx | Tarjeta + acciones | KEEP_REAL_LOGIC_RESKIN_UI | opinService: seguridad, límites, métricas y reacciones; callback author/comments | A05 |
| opin/OPINComposer.tsx | pages/OpinComposerPage.jsx | Crear/editar intención | KEEP_REAL_LOGIC_RESKIN_UI | No reemplazar status reales, límites ni corpus por useOpinStore | A05 |
| opin/EsenciaRail.tsx | esencias/EsenciasColumn.jsx; esencias/EsenciaCard.jsx; services/esenciasService.js | Contenido efímero | CREATE_ADAPTER | Dominio esencias independiente de OPIN; no campo kind persistente | A04 |
| chat/ChatComposer.tsx | chat/ChatInput.jsx; chat/PrivateChatWindowV2.jsx | Composer/reply/media | KEEP_REAL_LOGIC_RESKIN_UI | Seguridad pública/privada y consentimiento de contacto real | A06/A07 |
| chat/MessageBubble.tsx; MessageList.tsx | chat/ChatMessages.jsx; chat/PrivateChatWindowV2.jsx | Render mensajes | REPLACE_PRESENTATION_ONLY | Dedup clientId, paginación, receipts; reacción privada no disponible | A06/A07 |
| chat/RoomList.tsx; RoomIcon.tsx; RoomThread.tsx | lobby/RoomCard.jsx; pages/ChatPage.jsx | Lista/hilo sala | WRAP_REAL_COMPONENT | No montar dos ChatPage ni copiar sus efectos | A06 |
| chat/ParticipantsList.tsx | chat/ChatSidebar.jsx | Participantes/presencia | CREATE_ADAPTER | presenceService; bloques; usuarios invitados; sin fake online | A06 |
| chat/ConversationList.tsx; PrivateThread.tsx | chat/PrivateChatsQuickAccess.jsx; GlobalPrivateChatWindow.jsx | Inbox/hilo privado | KEEP_REAL_LOGIC_RESKIN_UI | PrivateChatContext posee open/close; registry único | A07 |
| chat/RequestsList.tsx; RequestPrivateModal.tsx | chat/PrivateChatRequestModal.jsx; PrivateChatInviteToast.jsx | Consentimiento privado | COMPLETE_PARTIAL_CAPABILITY | RPC send/respond existen; expiración/listado/cancelar requieren ingeniería | A08 |
| personas/PersonCard.tsx; ProfilePreview.tsx | baul/TarjetaUsuario.jsx; chat/UserProfileModal.jsx | Descubrimiento y preview | CREATE_ADAPTER | tarjetaService + userService públicos; nunca user privado | A09/A10 |
| personas/RelationActions.tsx; MatchModal.tsx | baul/MatchModal.jsx; MatchesList.jsx; socialService favorites | Interés/favorito/seguir separados | COMPLETE_PARTIAL_CAPABILITY | Interés candidato Baúl, favorito saved_profiles, follow sin consumidor completo | A09 |
| profile/EditProfileModal.tsx | profile/EditProfileModal.jsx | Editar perfil propio | KEEP_REAL_LOGIC_RESKIN_UI | useAuth.updateProfile; allowlist sin role/premium/verified | A10 |
| profile/PhotoManager.tsx | profile/PhotoUploadModal.jsx; AvatarSelector.jsx | Fotos/avatar | COMPLETE_PARTIAL_CAPABILITY | Avatar real; álbum y likes de fotos no equivalentes | A10/A18 |
| profile/ReceivedComments.tsx | profile/ProfileComments.jsx; baul/MensajeTarjetaModal.jsx | Comentarios privados recibidos | COMPLETE_PARTIAL_CAPABILITY | ProfileComments real también es placeholder; nota Baúl no equivalencia automática | A10 |
| profile/RelationsList.tsx | chat/FavoritesModal.jsx; baul/MatchesList.jsx | Relaciones propias | CREATE_ADAPTER | Favoritos reales; follower counts no inventados | A09 |
| notifications/NotificationItem.tsx; layout/NotificationsDropdown.tsx | notifications/NotificationBell.jsx; NotificationsPanel.jsx; SystemNotificationsPanel.jsx | Inbox y deep links | CREATE_ADAPTER | Una colección y un canal compartido; dedup id | A11 |
| safety/BlockDialogs.tsx; ReportWizard.tsx | chat/ReportModal.jsx; lobby/DenunciaModal.jsx; UserActionsModal.jsx | Bloquear/reportar | KEEP_REAL_LOGIC_RESKIN_UI | blockService/reportService; targets sin FK necesitan contrato | A13 |
| media/MediaUploader.tsx; hooks/useMediaUpload.ts | profile/PhotoUploadModal.jsx; supabaseMediaService.js | Upload/progreso | REPLACE_PRESENTATION_ONLY | Descartar uploader simulado; File/Blob comprimido real + bucket/path | A18 |
| settings/DeleteAccountFlow.tsx; pages/Settings.tsx | lobby/AjustesModal.jsx; verificationService.js | Cuenta/privacidad/seguridad | COMPLETE_PARTIAL_CAPABILITY | Sin job de borrado ni sesiones ni selfie real | A12/A14/A15 |
| pwa/InstallPrompt.tsx | ui/PWAInstallBanner.jsx; public/manifest.json | Instalación real | DISCARD_MAGIC_DUPLICATE | beforeinstallprompt/appinstalled reales; guías iOS visuales reutilizables | A19 |
| legal/CookieBanner.tsx; CookiePreferences.tsx; ConsentContext | communityPolicyGuard.js; política aceptación auth | Consentimiento cookies | COMPLETE_PARTIAL_CAPABILITY | localStorage de cookies no gatea analytics/marketing existentes | A03 |
| brand/BrandFire.tsx; Logo.tsx; FireLoader.tsx | brand/*; config/chactivoBrandTokens.js | Marca y loaders | REUSE_MAGIC_PRESENTATIONAL_COMPONENT | Comparar assets existentes; no segunda fuente de identidad | A17 |
| ui/*; index.css; tailwind.config.js | ui/*; index.css; tailwind.config.js; ThemeContext.jsx | Tokens/primitivas | REUSE_MAGIC_PRESENTATIONAL_COMPONENT | Namespace chat2: no sobrescribir semántica shadcn ni ThemeContext | A17 |
| pages/Admin.tsx; data/admin.ts | AdminPage.jsx; AdminTicketsPage.jsx; report/ticket/sanctions services | Moderación | KEEP_REAL_LOGIC_RESKIN_UI | No copiar sanciones en useState ni rol de props | A16 |
| SessionContext; SocialContext; PrototypeContext; hooks/social/*; data/*; utils/simulate.ts | AuthContext; SupabaseAuthProvider; PrivateChatContext; services | Backend de prototipo | DISCARD_MAGIC_DUPLICATE | Descartar estado de producto y fake timers; conservar tipos sólo como referencia visual | Todos |
| pages/SystemGallery.tsx | UI existentes | Galería interna | DISCARD_MAGIC_DUPLICATE | NO_APORTA en producción; fixtures aislados sólo en diseño | — |

### Presentación, toolchain, assets y accesibilidad

El contenedor real conserva ownership de sesión, listeners, validación, política comunitaria, límite de invitados, antispam, permisos y persistencia. La vista CHAT2 recibe datos normalizados, capabilities y callbacks. El callback debe propagar error y devolver resultado confirmado; una Promise resuelta con `false` o `{error}` no habilita toast de éxito.

No copiar el árbol `App.tsx` de Magic como aplicación raíz. No instalar sus manifests: el real usa Router 7 y Vite 4; Magic Router 6/Vite 5, versiones diferentes de lucide/framer-motion y sonner (ausente del producto real). Los dos manifests Magic además divergen entre sí; el package raíz contiene `date-fns/locale` como dependencia separada y versiones `latest`. Ninguno es fuente para reemplazar package.json real. Reusar Toast y primitives actuales; adaptar nombres de iconos a los instalados. Convertir presentación TSX a JSX si se conserva el toolchain actual.

Los nuevos tokens usan nombres que colisionan con colores semánticos existentes (`accent`, `surface`, `brand`, shadcn `--accent`). Aplicar scope `.chat2` y nombres CSS prefijados; si el portal sale de ese scope debe llevar el tema/tokens. No reemplazar globalmente src/index.css o tailwind.config.js. Los cambios de configuración, si luego son necesarios, pertenecen a ingeniería con revisión.

Modal Magic implementa Escape, foco inicial/restauración y scroll lock con contador, pero no se encontró focus trap cíclico ni inert del fondo: `aria-modal` solo no basta. Preferir adaptar Dialog/AlertDialog Radix existentes con diseño aprobado. Validar teclado en Menu/SegmentedTabs/drawers y overlays apilados.

Fotos generadas de personas son fixtures, nunca perfiles reales. Hero y skyline pueden servir como assets decorativos aprobados; conservar marca canónica existente si el hash/arte coincide, sin duplicar sistema de logos.

## 7. Contratos de datos y normalización

| Entidad | Shape Magic | Shape real / consumidor | Supabase target local | Mismatch/seguridad | Adapter |
| --- | --- | --- | --- | --- | --- |
| User | Person + SessionContext email/role; id=me | useAuth: id/uid, username, edad/age, isGuest,isAnonymous,isAdmin,_authProvider | auth.users + profiles + user_migration_map | No convertir Firebase UID en UUID; actor deriva de sesión; role nunca desde prop | A02 |
| Profile | Person{name,age,city,comuna,avatar,photos,bio,interests,availability,presence,lastActive,verified,likesYou,deleted} | mapSupabaseProfileToAppUser; getPublicProfileExtended público | profiles(id,username,display_name,bio,age,profile_role,comuna,avatar_url,profile_visible,role,verified,is_premium) | name←username; avatar←avatar_url; age opcional, no inventar edad/city; photos/interests/availability/lastActive/deleted no tienen equivalencia completa; profileRole != role autorización | A10 |
| OPIN | Opin{id,authorId,kind,intent,title,body,image,createdAt,expiresIn,status,reactions,reacted,comments[]} | opinService normalizeOpinPost: userId,text,title,status,type,imageUrl,isActive,likedBy,reactionCounts,expiresAt | opin_posts(id,author_id,content,title,type,intent_type,status,is_active,image_url,reaction_counts,deleted_at,...) + 037/038 | kind=esencia es otro dominio; body←text/content; mantener rawStatus; intención no traduce sin taxonomía; image_url puede path; comments por consulta separada | A05 |
| OPINComment | id,authorId,body,createdAt | id,userId/text o authorId/content según proveedor | opin_comments(id,post_id,author_id,content,status,created_at,deleted_at) | Límite UI280 vs target1200; borrar ajeno como dueño post no permitido por servicio target | A05 |
| OPINReaction | Opin.reactions:number/reacted:boolean | likedBy + likeCount distintos de reactions{emoji:[uid]} / reactionCounts | opin_likes(post_id,user_id); opin_reactions(post_id,user_id,reaction) | No sumar like y reacción para mutación; corazón UI debe elegir operación explícita | A05 |
| OPINFollow | following:string[] (persona) | Firestore users.opinFollowedPostIds + cache local de post IDs | opin_follows(follower_id,followed_id,created_at) | Target tabla sigue PERSONA, legacy sigue POST. Persistencia target no consumida; falta servicio | A09 |
| OPINSave | No tipo/estado/control dedicado | No API de guardado de post encontrada | opin_saves(user_id,post_id,created_at) | Tabla sin consumidor != end to end; no usar saved_profiles ni followPost como save | A05 |
| Room | id,name,description,icon,rules,participantIds,messages[] | roomsData + canAccessRoom; mensajes/presencia separados | rooms(id text,name,description,is_active,is_public,min_age) | No usar ocho fixtures ni seed SQL para abrir salas cerradas; rules/icon metadatos presentacionales permitidos por ID real | A06 |
| RoomPresence | Person.presence online/recent/offline/hidden + lastActive | mapPresence: userId,isOnline,connectionStatus,availableForChat,lastSeen | room_presence(room_id,user_id,is_online,connection_status,available_for_chat,available_for_chat_expires_at,last_seen_at) | Presencia por sala, no global; recent necesita umbral acordado; hidden y reciprocidad sin contrato; no-op typing público | A06 |
| Conversation | id,personId,messages[],unread:number,favorite | chatId/id,participants/participantIds,participantProfiles,lastMessage*,unread:boolean | conversations(id,kind,direct_key,last_message_*); 040 sobre legacy conversation_type | Derivar contraparte por miembros menos actor; no contar unread boolean como mensajes; favorite no campo soportado | A07 |
| ConversationMember | Implícito por personId | fetchMembers / membership last_read_at | conversation_members(conversation_id,user_id,member_role,joined_at,left_at,muted,last_read_at) | No creación de miembro desde frontend; RPC/membresía autorizan; grupo no equivale a privado 1:1 | A07 |
| PrivateMessage | id,authorId,body,image,createdAt,status,replyToId,reactions[],contact,uploadProgress | mapMessage: userId/senderUid,content,type,clientId,mediaPath/Bucket/Mime/Size,replyTo,deliveredTo/readBy | private_messages(id,conversation_id,sender_id,client_id,content,message_type,media_*,reply_to,deleted_at); private_message_receipts | 040 conserva author_id/media legacy y client_id nullable para históricos; no llenar UUID falso; estado read sólo receipts, no timers; reacción privada/contact libre sin soporte | A07 |
| PrivateRequest | id,personId,direction,message,status,createdAt,expiresInDays,origin | sendPrivateChatRequest → notificationId/requestId; respond → chatId; mapNotification status | 040: private_requests(from_user_id,to_user_id,status,message,conversation_id); 002 original requester_id/recipient_id | Contrato target depende generación: 040 conserva from/to; no expires_at/expired; lista enviada/cancelar API faltante; origin no persistido | A08 |
| Notification | id,type,title,body,time,group,read,href,personId,stale | mapNotification: id,type,from,requestId,chatId,read,timestamp,content | Remoto/040: notifications(user_id,actor_id,type,title,message,resource_type,resource_id,is_read,created_at); 002/011 usan content/entity_*/read_at | No apuntar cliente a schema inicial incompatible; proyección desde servicio existente; href derivado por allowlist; group calculado timezone local; stale por resolución real | A11 |
| Follow | following/followers arrays | Sólo follow de publicaciones actual; no follow persona completo | Candidato opin_follows (persona) | Evitar segundo dominio follow paralelo; ingeniería certifica contrato y permisos | A09 |
| Favorite | favorites:string[]; conversation.favorite independiente | getFavorites → [{profile_id,created_at}]; addToFavorites/removeFromFavorites | saved_profiles(owner_id,profile_id,created_at) | Favorito de persona privado del dueño; no favorito conversación; hidratar perfiles públicos | A09 |
| Interest | interests:string[]; people.likesYou boolean | tarjetaService darLike/quitarLike + yaLeDiLike | baul_likes(actor_id,target_id,created_at), vía set_baul_like | Interés social distinto de intereses temáticos profile.interests; target person=card necesita decisión | A09 |
| Match | SocialContext.isMatch: interests includes && likesYou | verificarMatch/obtenerMisMatches con ID compuesto | baul_matches(user_a,user_b,status,created_at,updated_at), baul_match_reads | Derivar sólo resultado servidor; ID estable user_a:user_b ordenado; no ensureConversation automático por match | A09 |
| Media | MediaFileInfo{name,originalKB,compressedKB,previewUrl}; image:string | {bucket,path,mimeType,size,url}; avatar wrapper retorna URL | Storage buckets avatars/card-media/chat-public/chat-private; media_objects metadatos preparados no persistidos por uploadSupabaseMedia | No afirmar que toda subida escribe media_objects; persistir objeto/path en dominio; URL firmada TTL3600 vista; revocar blob; HEIC no permitido; progreso exacto no expuesto | A18 |
| Block | blocked:string[]; cancelPendingWith local | blockService → bool/list IDs + subscribe | blocks(blocker_id,blocked_id,reason,created_at) | Bloqueo bidireccional para mensajes RPC; descubrimiento/privacidad/cancelación de pendientes requieren demostración backend | A13 |
| Report | ReportTarget{type,id,label}; map CA-random → reviewing | createReport(reportData) → UUID; getUserReports → status | reports(id,reporter_id,reported_user_id,message_id,private_message_id,reason,details,status,created_at,resolved_at) | Mapear razón/details; sin FK OPIN/Esencia/photo/profile-comment; reported_user_id recibe USER UUID, nunca ID de contenido; evidencia sin upload | A13 |
| Esencia (adicional) | Opin kind=esencia, body,expiresIn | esenciaId/userId/mensaje/createdAtMs/expiresAtMs | esencias(id,user_id,message,created_at,expires_at) | Dominio separado sin reacciones/edición en servicio; 15 es máximo display global, no cuota de autor; mínimo3 real vs10 Magic | A04 |
| ProfileComment/OwnPhoto (adicional) | ProfileComment{id,authorId,body,createdAt}; OwnPhoto{id,src,likes,main} | ProfileComments real es mock; sendProfileComment Supabase throws; avatar único real | Sin álbum/comentarios perfil privados certificados; baul_notes es dominio existente distinto | No reutilizar notas Baúl sin revisar privacidad/ciclo; comentario privado no es OPINComment | A10 |

### Conversiones e invariantes

1. Mantener identidad estable de backend: Magic `me` se resuelve al actor; IDs de UI nunca se usan como autoría o membresía. Los documentos históricos Firebase conservan UID hasta un mapping certificado por CH-01; no UUID fabricado.
2. OPIN conserva `rawStatus`. `buscando/hablando/quiero_mas/active` se pueden agrupar visualmente como activo sin reescribirlos; `pausado→paused`, `cerrado→closed`; `hidden/deleted/expired` no se publican como activo. `moderated` no es sinónimo automático de hidden porque no prueba razón moderación. Al reanudar se conserva el estado abierto previo; si no se conoce, ingeniería debe devolverlo.
3. No normalizar seis intents Magic (`conversar, amistad, planes, esta-noche, deporte, cultura`) sobre type=crush ni Baúl (`conversar, ligar_ahora, ligar_esta_semana, amistad, panorama, sin_definir`) sin contrato de producto. Puede mostrarse etiqueta de sólo lectura o deshabilitar filtro hasta mapping aprobado.
4. Corazón OPIN, reacción emoji, interés Baúl, favorito persona, follow autor, follow post y save post son siete acciones con persistencias distintas; no compartir toggle ni contador por conveniencia visual.
5. Mensajes: body←content, authorId←senderUid/userId, image←URL resuelta de mediaPath/Bucket, createdAt←timestamp ISO convertido sólo para render. `replyToId` Magic debe llevarse a replyTo completo existente; mantener ID/clientId del servidor y metadatos. Emoji UI mapea explícitamente a claves de reacción reales; no escribir reacción privada en tabla pública.
6. Notificaciones: usar mapper canónico remoto legacy/A5.2 (`message`, `resource_type/resource_id`, `is_read`). `002`/`011` son arquitectura inicial con `content/entity_*/read_at`, no contrato desplegado demostrado. Ingeniería concilia todas las notificaciones sistema con este modelo antes del frontend. Nunca hacer fallback silencioso entre columnas en JSX.
7. LikesYou, followers, online, createdAt='ahora', expiresIn y group de fixtures no son datos persistidos. group/hora son derivados; online y unread vienen de servicios. Ausente no equivale a cero conocido: las stats de perfil real con cero fijo deben etiquetarse unsupported/ocultarse, no presentarse como medida.
8. Cada puerto expone capabilities reales: no activar opciones sin servicio. Los puertos que requieren queries/RPC nuevos son entregables de ingeniería, no adapters que Lovable deba inventar.

### Evidencia SQL y mappers

| Dominio | Evidencia |
| --- | --- |
| Identidad/perfiles/rooms | `R:supabase/migrations/202608270001_identity_profiles.sql:7` |
| Mensajes/requests/presencia/notificaciones/bloqueos/reportes | `R:supabase/migrations/202608270002_chat_private_moderation.sql:5` |
| OPIN/social/Baúl/media | `R:supabase/migrations/202608270003_opin_baul_media.sql:21` |
| RPC privado/receipts | `R:supabase/migrations/202608270006_private_chat_rpc.sql:64` |
| Reconciliación generación remota | `R:supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql:116` |
| Normalización perfil y allowlist | `R:src/services/supabaseProfileService.js:75` |
| Normalización privado y receipt real | `R:src/services/supabasePrivateChatService.js:34` |
| Esencias separadas | `R:src/services/esenciasService.js:32` |
| Pauses target | `R:supabase/migrations/202608270038_opin_posts_status_pausado.sql:86` |

## 8. Adapters A01–A19: interfaces propuestas, no implementaciones

| ID | Interfaz/view model propuesto | Interfaz existente a preservar | Responsabilidad y límite exacto | Estado |
| --- | --- | --- | --- | --- |
| A01 | AdvisorPort.ask(question,history) → Promise<AdvisorReply> | Sin servicio de IA pública equivalente; guía getChactivoAssistantReply | INGENIERÍA primero: backend AI de producto o guía explícitamente no-AI; Lovable sólo componente de entrada/render | BLOQUEADO |
| A02 | AuthView: user/loading/authReady + login(email,password)→boolean; register(userData)→boolean; logout() | useAuth canónico; supabaseAuthService resetPassword/updatePassword retornan {error,...} | NO reemplazar provider. register requiere username,email,password,age,profileRole,comuna,communityPolicyAccepted/version; Magic no pide profileRole. Ingeniería define campo/derivación sin inventar autorización. Mantener confirmación email; return false = error. Recovery callback /reset-password a /restablecer por router de ingeniería | PARCIAL |
| A03 | ConsentView.save(categories); legal content by slug | Política comunidad real + aceptación auth; ConsentContext sólo local | Lovable consume textos aprobados. Ingeniería implementa bloqueo real de analytics/marketing; localStorage permitido para preferencias cookies con validación de shape/version | PARCIAL |
| A04 | AhoraView + EsenciaView read/create, no fake OPIN kind | esenciasService.createEsencia(uid,username,avatar,mensaje); subscribeToActiveEsencias(onUpdate,onError) | Transformación pura mensaje→body, userId→authorId, ISO→etiqueta; consulta independiente. Ingeniería fija cuota autor, permisos, delete/reaction si requeridos. Agregación Ahora falla por sección sin esconder fuentes con errores como empty | PARCIAL |
| A05 | OpinView read/create/edit/status/delete/like/reaction/comments/profile metrics | opinService público existente (Firebase); supabaseOpinService target inactivo | Lovable puede mantener handlers actuales al reskin de superficie existente. Nuevo CHAT2 Supabase espera cutover de CH-01 + identidad/corpus/media. UI conserva rawStatus, no conoce Firestore/SQL. Ingeniería entrega mismo contrato estable, límites y taxonomía | BLOQUEADO nuevo wiring |
| A06 | RoomView: allowedRooms, messages, participants, send/retry/react/reply, lifecycle dispose | ChatPage handlers; chatService; presenceService; roomsData/canAccessRoom | Lovable adapta JSX/presentación alrededor de controladores existentes. Extracción de controlador o façade pertenece ingeniería para no duplicar 8k líneas ChatPage. sendMessage devuelve {message,error}; no await-éxito implícito. Aceptar sólo catálogo permitido | PARCIAL |
| A07 | PrivateThreadView: conversation/members/messages, send/retry/reply, read/delivered/typing, dispose | PrivateChatContext + socialService/supabasePrivateChatService | Preservar una instancia y receipts reales. Ingeniería entrega VM de contraparte/unread y resuelve consentimiento previo obligatorio. Compartir contacto consume RPC bilateral, no payload contact mock. Reacción privada y favorite hilo quedan unsupported | BLOQUEADO consentimiento |
| A08 | RequestsView: received/sent/query + send/respond + capabilities(cancel,expire,resend) | sendPrivateChatRequest(fromUid,toUid,{message}); respondToPrivateChatRequest(uid,requestId,accepted) | Send retorna notificationId alias de requestId; normalize a requestId. Aceptar retorna chatId persistido. Ingeniería entrega listado ambos sentidos, cancelación, expiración/cooldown si producto lo exige; notificaciones sólo snapshot parcial. No inventar SQL en frontend | PARCIAL |
| A09 | PeopleRelationsView: discover/query/profile ids; favorite/interested/followed separados | tarjetaService/supabaseBaulService; socialService favoritos; userService proyección | Lovable transforma shape sólo tras port entregado. Ingeniería ratifica Baúl como interés Persona, implementa follows/saves y contadores reales. Ningún nuevo Firebase ni consulta profiles irrestricta | PARCIAL |
| A10 | ProfileView: getPublic/getOwn/updateOwn + media/comment capabilities | useAuth.updateProfile→boolean; getPublicProfileExtended; avatar upload | Mapear name→username y bio→bio. description/estado/interests de UI actual se ignoran por allowlist Supabase: no falso Guardado. No city/availability inventados. Fotos adicionales y comentarios privados unsupported hasta backend. Unificar corpus OPIN del getter público | PARCIAL |
| A11 | NotificationsView: subscribe, unread, mark(ids), delete(ids), resolveTarget | socialService.subscribeToNotifications + systemNotificationsService comparte registry | No segundo canal físico por campana/página. Ingeniería entrega store único y mapper tipo recurso; A5.2 tiene is_read/resource_*, no escoger schema en UI. Marcar todas significa conjunto explícito y reporte de errores parciales | PARCIAL |
| A12 | PreferencesView: supported keys/read/update + capabilities | updateSupabasePreferences; savePushInterestPreferences; profileVisible | Transformación permitida sólo de claves ya soportadas, sin prometer privacidad granular. Fotos/presencia recíproca/email semanal/push Supabase ausentes. Backend debe certificar enforcement y transport antes de habilitar | PARCIAL |
| A13 | SafetyView.block/unblock/report({targetType,targetId,actorTargetId,reason,details,evidence}) | blockService + reportService; reports FK actual usuario/public/private message | Adapter puro sólo para tres tipos soportados: user→reportedUserId; public-message→messageId+reportedUserId; private-message→privateMessageId+reportedUserId. Otros targets y evidencia/cascada de bloqueo ingeniería. No crear caso antes de respuesta UUID | PARCIAL |
| A14 | SecurityView.verification; recovery; currentSession; supported sessions controls | verificationService actividad/conexiones; supabaseAuthService | No reinterpretar verified como selfie. Ingeniería define verificación de identidad, sesiones y revocación si aprobadas. No descartar seguridad real por badge vistoso | BLOQUEADO nuevos claims |
| A15 | AccountLifecycleView schedule/cancel/status/reauth | NO interfaz existente para ciclo 30 días | Ingeniería debe entregar servicio autenticado, reauth, jobs, privacidad, anonimización/retención y tests. Lovable sólo componentes cerrados de presentación sin activar en producción | BLOQUEADO |
| A16 | ModerationView reports/tickets/actions/room controls/broadcast | reportService; sanctionsService; ticketService; systemNotificationsService | Mantener AdminPage, roles y controles confiables. Ingeniería resuelve moderator vs admin, atomicidad sanción+reporte+notificación, slow/pause y evidencia. Lovable reskin separado sin reemplazar permisos | PARCIAL |
| A17 | NavigationView + ThemeView; tokens scoped y route destinations permitidos | App.jsx guards; ThemeContext; brand tokens y router actual | Lovable consume props/callbacks; ingeniería hace registro de rutas/aliases y política guests. No segundo BrowserRouter, Auth/Theme/PrivateChat provider. Tokens chat2 scoped; no overwrite global de shadcn. Dark target exige resolver default y persistencia actual light-only boot | PARCIAL |
| A18 | MediaView.choose(File)→compressed Blob; upload→{bucket,path,mimeType,size,url}; cancel/retry | supabaseMediaService; photoUploadService; payloads de chat reales | Lovable puede envolver el servicio certificado con estado de UI. NO falsa compresión/progreso. SDK actual no expone progreso fino/AbortSignal: indeterminado y cancelación antes de upload, ingeniería si necesita abortar en vuelo. URL firmada no se persiste como referencia | PARCIAL |
| A19 | InstallView canPrompt/prompt/userChoice/installed | PWAInstallBanner.jsx; beforeinstallprompt/appinstalled | Reusar handler/evento existente; guía iOS presentacional. No editar manifest/SW ni sustituir evento por timer | DISPONIBLE presentación |

## 9. Flujos reales: servicios, backend, persistencia y seguridad

| Flujo | Adapter | Archivo real | Servicio/hook/context | Query/RPC/Storage/realtime | Backend | Seguridad |
| --- | --- | --- | --- | --- | --- | --- |
| nav | A17 | `R:src/App.jsx:1` | Router + resolveProtectedRoute | Sin persistencia; guards existentes | UNKNOWN | Navegación local; no decide autorización |
| ai | A01 | `R:src/services/chactivoOnboardingAssistantService.js:1` | getChactivoAssistantReply | Respuestas guionadas locales; no endpoint de IA pública encontrado | UNKNOWN | Público; no datos de usuarios ni claves en cliente |
| auth | A02 | `R:src/contexts/SupabaseAuthProvider.jsx:1` | useAuth.login/register/logout | supabaseAuthService → Supabase Auth; profiles | SUPABASE_CERTIFIED_OR_TARGET | loading pendiente; guest/anónimo no es cuenta registrada; no rol desde props |
| recovery | A02 | `R:src/services/supabaseAuthService.js:1` | resetPassword / updatePassword | auth.resetPasswordForEmail / auth.updateUser | SUPABASE_CERTIFIED_OR_TARGET | Recovery session válida; callback ausente; no prometer revocar sesiones |
| theme | A17 | `R:src/contexts/ThemeContext.jsx:1` | useTheme.toggleTheme | DOM class + localStorage chactivo-theme | UNKNOWN | Preferencia visual, no dato de negocio; dark no persiste al recargar con flag actual |
| legal | A03 | `R:src/content/communityPolicy.js:1` | communityPolicyGuard / aceptación Auth | Texto estático; aceptación de comunidad en profiles; consentimiento cookies nuevo | UNKNOWN | Cookies no equivalen a aceptación comunitaria; integrar gate real de trackers |
| opin | A05 | `R:src/services/opinService.js:1` | getOpinFeed / getOpinPostById / getMyOpinPosts | Firestore opin_posts vía Firebase Auth; target supabaseOpinService inactivo | FIREBASE_LEGACY | Owner en edit/delete/status; anti-contacto, límites y blocks reales; no puente de identidad improvisado |
| opincomment | A05 | `R:src/components/opin/OpinCommentsModal.jsx:1` | getPostComments / addComment / deleteComment | opinService → Firestore opin_comments; target opin_comments | FIREBASE_LEGACY | Autor real para delete; Magic permite dueño OPIN borrar ajeno pero target service no lo permite |
| opinmedia | A05/A18 | `R:src/pages/OpinComposerPage.jsx:1` | uploadOpinPhotoToSupabase + createOpinPost | Supabase card-media + metadato post Firestore; firmado target sólo Supabase reader | MIXED_TRANSITIONAL | Sesión Supabase para Storage, Firebase para post; contrato doble bloqueado |
| esencia | A04 | `R:src/services/esenciasService.js:1` | createEsencia / subscribeToActiveEsencias | esencias + profiles + realtime según selector; Firebase legacy alternativo | MIXED_TRANSITIONAL | 3..300 caracteres, 7 días, 15 esencias mostradas globalmente; no cuota por usuario certificada |
| room | A06 | `R:src/pages/ChatPage.jsx:1` | handleSendMessage / handleRetryMessage / handleMessageReaction | chatService → supabaseChatService; messages + message_reactions + Realtime | MIXED_TRANSITIONAL | canAccessRoom + guests/política/edad; auth.uid autor; conservar validación/antispam y clientId |
| presence | A06 | `R:src/services/supabasePresenceService.js:1` | joinRoom / leaveRoom / subscribeToRoomUsers | room_presence + profiles; realtime por room_id | SUPABASE_CERTIFIED_OR_TARGET | Owner escribe presencia; filtrar blocks; hidden/reciprocity privacidad aún no garantizados |
| private | A07 | `R:src/contexts/PrivateChatContext.jsx:1` | socialService + supabasePrivateChatService | RPC get_or_create_direct_conversation/send_private_message; private_messages/members/receipts | MIXED_TRANSITIONAL | auth actor + membresía + blocks RLS/RPC; aceptación estricta NO exigida por get_or_create |
| request | A08 | `R:src/services/supabasePrivateChatService.js:1` | sendPrivateChatRequest / respondToPrivateChatRequest | send_private_request / respond_private_request → private_requests + notifications | SUPABASE_CERTIFIED_OR_TARGET | Receptor acepta/rechaza; no cancelar/expirar desde setState; from/to schema legacy 040 |
| contact | A07 | `R:src/services/supabasePrivateChatService.js:1` | request/respond/revokePrivateChatContactShare | RPC request_private_contact_share / respond_private_contact_share / revoke_private_contact_share | SUPABASE_CERTIFIED_OR_TARGET | Compartir teléfono por consentimiento bilateral, revocación y caducidad; no mensaje libre contact de Magic |
| people | A09 | `R:src/services/tarjetaService.js:1` | obtenerTarjetasRecientes / obtenerTarjetasCercanas / obtenerTarjeta | supabaseBaulService → baul_cards + profiles + room_presence (o Firebase legacy) | MIXED_TRANSITIONAL | card_visible + expiración; no usar searchUsers como enumeración global; no distancia exacta |
| interest | A09 | `R:src/services/supabaseBaulService.js:1` | darLike / quitarLike / verificarMatch / obtenerMisMatches | set_baul_like → baul_likes/baul_matches; perfil de tarjeta | SUPABASE_CERTIFIED_OR_TARGET | Match lo devuelve servidor; equivalencia interés de PERSONA con Baúl debe ratificarse |
| favorite | A09 | `R:src/services/socialService.js:1` | addToFavorites / removeFromFavorites / getFavorites | Supabase saved_profiles(owner_id,profile_id) o Firestore legacy | MIXED_TRANSITIONAL | Favorito sólo del dueño; perfil != conversación favorita |
| follow | A09 | `R:src/pages/OpinFeedPage.jsx:1` | handleToggleFollow; get/savePersistedFollowedOpinPostIds | localStorage + Firestore users.opinFollowedPostIds; target opin_follows sin fachada | FIREBASE_LEGACY | Follow post actual != follow persona; no reutilizar array equivocadamente |
| profile | A10 | `R:src/contexts/SupabaseAuthProvider.jsx:1` | useAuth.updateProfile; userService.getPublicProfileExtended | profiles + private_contacts separados; public projection + Baúl + OPIN directo Supabase | MIXED_TRANSITIONAL | Allowlist; updateProfile retorna boolean; false es fallo; no role/verified/premium; description no se traduce a bio sola |
| photos | A10/A18 | `R:src/services/photoUploadService.js:1` | uploadProfilePhoto / uploadProfilePhotoToSupabase | Storage avatars; profiles.avatar_url; álbum/likes sin contrato | SUPABASE_CERTIFIED_OR_TARGET | Owner; JPEG/PNG/WebP; 80 KiB avatar; no escribir blob URL |
| profilecomment | A10 | `R:src/services/supabasePrivateChatService.js:1` | sendProfileComment → PROFILE_COMMENTS_PENDING_SUPABASE_SCHEMA | Sin schema de comentarios perfil; legacy socialService escribe notificación profile_comment | MIXED_TRANSITIONAL | Sólo receptor debería leer; nota Baúl es otro dominio y no permite asumir delete/read de perfil |
| notification | A11 | `R:src/services/supabasePrivateChatService.js:1` | subscribeToNotifications / markNotificationAsRead / deleteNotification | Registro compartido notifications:{uid}; tabla notifications is_read/resource_type/resource_id/message | SUPABASE_CERTIFIED_OR_TARGET | Owner; deep link permitido a entidad autorizada; stale si eliminado/bloqueado |
| preferences | A12 | `R:src/services/supabaseProfileService.js:1` | updateSupabasePreferences / updateSupabaseProfile | user_preferences.preferences JSON; profiles.profile_visible; sin fachada granular privacy completa | SUPABASE_CERTIFIED_OR_TARGET | Guardar preferencia no implica RLS/privacy; no falsas promesas de ocultación |
| push | A12 | `R:src/services/pushNotificationService.js:1` | requestNotificationPermission / canRequestPush / savePushInterestPreferences | FCM/Firestore legacy; Supabase-first canRequestPush=false y permiso retorna null | MIXED_TRANSITIONAL | No activar visualmente push ni email semanal sin canal real; conservar preferencias válidas |
| block | A13 | `R:src/services/blockService.js:1` | blockUser / unblockUser / subscribeToBlockedUsers | blocks + realtime; legacy alternativo; no cancelPendingWith persistente demostrado | MIXED_TRANSITIONAL | Owner auth uid; protección bidireccional en RPC; listados UI no equivalen a privacidad RLS |
| report | A13 | `R:src/services/reportService.js:1` | createReport / getUserReports / updateReportStatus | reports + RPC admin_update_report_status; FK user/message/private_message | SUPABASE_CERTIFIED_OR_TARGET | Reporte tipado: jamás postId/fotoId como reported_user_id; UUID servidor es caso, no CA-random |
| verify | A14 | `R:src/services/verificationService.js:1` | getUserVerificationStatus / recordUserConnection | get_my_verification_status / record_user_connection; set_my_verification | SUPABASE_CERTIFIED_OR_TARGET | Verificación de actividad NO selfie/identidad; no reutilizar insignia para nueva afirmación |
| sessions | A14 | `R:src/services/supabaseAuthService.js:1` | getCurrentSession / signOut | Auth sesión actual; sin inventario de dispositivos ni revocación individual | SUPABASE_CERTIFIED_OR_TARGET | No mostrar dispositivos/ubicaciones falsos ni confirmar revocación ajena |
| delete | A15 | `R:src/contexts/SupabaseAuthProvider.jsx:1` | logout existe; scheduleDeletion/cancelDeletion NO | No job/API de eliminación diferida, reauth ni anonimización encontrados | UNKNOWN | Contraseña no se valida por longitud; servidor debe confirmar ciclo/retención |
| admin | A16 | `R:src/pages/AdminPage.jsx:1` | reportService + sanctionsService + ticketService | reports/moderation_actions; tickets/ticket_messages; RPC admin/send_ticket_message | MIXED_TRANSITIONAL | AdminPage exige admin/administrator, Magic moderator; matriz de permisos servidor requerida |
| pwa | A19 | `R:src/components/ui/PWAInstallBanner.jsx:1` | beforeinstallprompt / appinstalled / userChoice | public/manifest.json + iconos; navegador | UNKNOWN | Instalar requiere evento navegador; guía iOS no es confirmación de instalación |
| media | A18 | `R:src/services/supabaseMediaService.js:1` | compressSupabaseImage / uploadSupabaseMedia / refreshSignedMediaUrl | Storage avatars/card-media/chat-public/chat-private + path/mime/size | SUPABASE_CERTIFIED_OR_TARGET | JPEG/PNG/WebP 10 MiB entrada, 140 KiB salida (avatar 80 KiB); no HEIC soportado |

## 10. Inventario completo de las 174 interacciones

Cada fila se enlaza por `Flujo / adapter` con las secciones 8 y 9: allí están el archivo real, servicio, query/RPC, persistencia, backend y seguridad. Los handlers Magic llegan a estado React; no implican que el ZIP ya esté conectado.

Se conserva una sola vez el contrato repetido en las 174 filas originales: **éxito** = reflejar resultado confirmado y refrescar la fuente real; **error** = conservar datos/draft, mostrar error real y permitir reintento sin éxito ficticio. Para navegación o apertura/cierre local, el estado es visual y no prueba persistencia. Las reglas transversales siguientes detallan las operaciones asíncronas. `Sin control` identifica un mínimo solicitado que el ZIP no ofrece.

Responsabilidad común Lovable: presentación y callback aprobado. Si la fila está en CONFLICTO/MOCK/EXISTE_PARCIAL, no activar la porción faltante hasta entrega del contrato. Ingeniería conserva/certifica el puerto, seguridad y backend, y resuelve la restricción concreta de cada fila. En la matriz maestra original el riesgo era CRÍTICO para auth/OPIN/private/request/delete, ALTO para los demás flujos de negocio y MEDIO para navegación/tema/PWA/legal.

| ID / área | Control | Fuente Magic | Handler → store/context | Flujo / adapter | Estado | Resultado / restricción concreta |
| --- | --- | --- | --- | --- | --- | --- |
| I001 Landing | Enviar consulta/chip | `M:src/components/landing/AIAdvisor.tsx:1` | ask / adapter.ask | ai / A01 | EXISTE_PARCIAL | Magic scriptedAdvisor responde por keywords en 700ms; real es guía temática de onboarding, no IA libre |
| I002 Landing | Reintentar consulta fallida | `M:src/components/landing/AIAdvisor.tsx:1` | ask(t.failed) | ai / A01 | EXISTE_PARCIAL | No repetir historial ni incluir datos de sala; endpoint backend pendiente |
| I003 Landing | Ocultar/abrir conversación | `M:src/components/landing/AIAdvisor.tsx:1` | setExpanded | ai / A01 | EXISTE_PARCIAL | Estado visual local reutilizable |
| I004 Landing | Entrar | `M:src/pages/Landing.tsx:1` | PublicHeader / Link /entrar | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | Reskin sobre lógica existente |
| I005 Landing | Crear cuenta | `M:src/pages/Landing.tsx:1` | Link /crear-cuenta | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | Reskin sobre lógica existente |
| I006 Landing | Atajos Chat/OPIN/Personas/Salas/Intenciones | `M:src/pages/Landing.tsx:1` | setGate → AuthGateModal | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | Todos requieren cuenta en target; decisión pública actual distinta |
| I007 Landing | Redirect sesión existente | `M:src/pages/Landing.tsx:1` | isAuthenticated → Navigate /ahora | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | Esperar hidratación real |
| I008 Landing | Cambiar tema | `M:src/components/layout/PublicHeader.tsx:1` | toggleTheme | theme / A17 | EXISTE_VISUALMENTE_DISTINTO | Reskin sobre lógica existente |
| I009 Legal | Abrir términos/privacidad/cookies/normas/seguridad | `M:src/pages/Legal.tsx:1` | LEGAL_DOCS.find / slug | legal / A03 | EXISTE_PARCIAL | No asumir textos demo vigentes |
| I010 Legal | Configurar cookies desde landing/footer/seguridad | `M:src/pages/Legal.tsx:1` | openPreferences | legal / A03 | EXISTE_PARCIAL | ConsentContext guarda localStorage, falta enforcement de trackers |
| I011 Legal | Aceptar todas/rechazar opcionales/guardar preferencias | `M:src/pages/Legal.tsx:1` | ConsentProvider.save | legal / A03 | EXISTE_PARCIAL | No confundir persistencia de preferencia local con backend falso |
| I012 Auth | Enviar email/contraseña | `M:src/pages/auth/Login.tsx:1` | submit → signIn | auth / A02 | EXISTE_VISUALMENTE_DISTINTO | No email prefijo bloqueado ni contraseña error1234 |
| I013 Auth | Mostrar/ocultar contraseña y recordar | `M:src/pages/auth/Login.tsx:1` | setShow / setRemember | auth / A02 | EXISTE_VISUALMENTE_DISTINTO | Recordar es estado local sin efecto real en Magic; no cambiar persistencia SDK en UI |
| I014 Auth | Enlace recuperar y crear cuenta | `M:src/pages/auth/Login.tsx:1` | Link | auth / A02 | EXISTE_VISUALMENTE_DISTINTO | Resolver destinos locales tras auth |
| I015 Auth | Cerrar sesión desde menú | `M:src/components/layout/AppShell.tsx:1` | AppShell.signOut | auth / A02 | EXISTE_VISUALMENTE_DISTINTO | Esperar logout real y cleanup de canales |
| I016 Auth | OAuth Google/Apple | `M:src/components/auth/AuthLayout.tsx:1` | SocialAuthButtons | auth / A02 | EXISTE_PARCIAL | Botones disabled de presentación: no habilitar proveedor sin contrato/configuración |
| I017 Registro | Validar alias/email/edad/contraseñas | `M:src/pages/auth/Register.tsx:1` | next | auth / A02 | EXISTE_PARCIAL | No usado* email ficticio; backend confirma colisión real y mayoría de edad |
| I018 Registro | Datos comuna/bio/intereses + términos/privacidad | `M:src/pages/auth/Register.tsx:1` | create → register | auth / A02 | EXISTE_PARCIAL | Magic ignora birth al crear Person; mapear allowlist y consentimiento real |
| I019 Registro | Crear cuenta y destino | `M:src/pages/auth/Register.tsx:1` | navigate(destino) | auth / A02 | EXISTE_PARCIAL | Destinos allowlist; confirmación email puede impedir sesión inmediata |
| I020 Recovery | Solicitar enlace | `M:src/pages/auth/RecoverPassword.tsx:1` | submit | recovery / A02 | LEGACY_REUTILIZABLE | Usar resetPassword y resultado error; no confirmar envío por timer |
| I021 Recovery | Abrir enlace demo | `M:src/pages/auth/RecoverPassword.tsx:1` | Link /restablecer | recovery / A02 | LEGACY_REUTILIZABLE | Eliminar enlace demo; callback real actualmente apunta /reset-password sin ruta |
| I022 Recovery | Validar token expirado | `M:src/pages/auth/ResetPassword.tsx:1` | params.estado | recovery / A02 | CONFLICTO | La URL estado=expirado no verifica token real |
| I023 Recovery | Guardar nueva contraseña | `M:src/pages/auth/ResetPassword.tsx:1` | submit | recovery / A02 | CONFLICTO | No prometer cierre de otras sesiones sin backend probado |
| I024 Ahora | Continuar conversación sin leer | `M:src/pages/Ahora.tsx:1` | unreadConvs → Link | private / A07 | EXISTE_PARCIAL | Inbox real retorna boolean unread; badge cuenta conversaciones, no mensajes |
| I025 Ahora | Ver solicitudes pendientes | `M:src/pages/Ahora.tsx:1` | pendingRequests → Link | private / A07 | EXISTE_PARCIAL | Lista recibida vía notificaciones es parcial |
| I026 Ahora/Esencias | Listar/abrir Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | setViewing | esencia / A04 | EXISTE_PARCIAL | Leer esenciasService; no social.opins kind=esencia |
| I027 Ahora/Esencias | Crear Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | onCreate → OPINComposer | esencia / A04 | EXISTE_PARCIAL | Límite 15 Magic por usuario no corresponde a límite global de visualización real |
| I028 Ahora/Esencias | Reaccionar Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | toggleOpinReaction | esencia / A04 | EXISTE_PARCIAL | NO endpoint equivalente en esenciasService |
| I029 Ahora/Esencias | Invitar desde Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | openRequest | esencia / A04 | EXISTE_PARCIAL | Usar autor real de esencias y A08 |
| I030 Ahora/Esencias | Reportar Esencia | `M:src/components/opin/EsenciaRail.tsx:1` | openReport type=opin | esencia / A04 | EXISTE_PARCIAL | Esencia != post OPIN; target report contract pendiente |
| I031 Ahora | Personas disponibles/perfil | `M:src/pages/Ahora.tsx:1` | available → navigate /u/id | people / A09 | EXISTE_PARCIAL | Presence real limitada a fuentes permitidas, no people.presence estática |
| I032 Ahora | Salas activas/entrar | `M:src/pages/Ahora.tsx:1` | activeRooms → Link | people / A09 | EXISTE_PARCIAL | No inferir actividad por mensajes hardcoded; catálogo real manda |
| I033 Ahora | OPIN para ti/abrir tarjetas | `M:src/pages/Ahora.tsx:1` | OPINCard | opin / A05 | EXISTE_PARCIAL | Composición sin ranking inventado; same OPIN handlers abajo |
| I034 Ahora | Novedades/abrir notificación | `M:src/pages/Ahora.tsx:1` | NotificationItem | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | Reskin sobre lógica existente |
| I035 OPIN | Feed/listar/reintentar | `M:src/pages/OpinFeed.tsx:1` | visible / usePageData.retry | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Reintento real; no populated tras 900ms |
| I036 OPIN | Filtros intención/todos | `M:src/pages/OpinFeed.tsx:1` | setFilter | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Taxonomía intención Magic distinta del type/intent_type real |
| I037 OPIN | Mis OPIN | `M:src/pages/OpinFeed.tsx:1` | filter=mios | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Preservar no activos propios; sin userId literal me |
| I038 OPIN | Editar OPIN | `M:src/pages/OpinFeed.tsx:1` | onEdit → composer | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Servicio owner; no reemplazo de post histórico |
| I039 OPIN | Crear OPIN | `M:src/pages/OpinFeed.tsx:1` | openNew → composer | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Conservar límites y sanitización de opinService |
| I040 OPIN | Publicar/guardar edición | `M:src/components/opin/OPINComposer.tsx:1` | submit → createOpin/updateOpin | opin / A05 | CONFLICTO | Magic 500 y mínimo10; servicios actuales difieren; mantener validación real sin destruir posts largos |
| I041 OPIN | Pausar/reanudar | `M:src/components/opin/OPINCard.tsx:1` | OPINCard.updateOpin | opin / A05 | CONFLICTO | paused ↔ pausado; reanudar conserva buscando/hablando/quiero_mas |
| I042 OPIN | Cerrar | `M:src/components/opin/OPINCard.tsx:1` | ConfirmDialog → updateOpin closed | opin / A05 | CONFLICTO | closed ↔ cerrado; no inferir is_active false para toda presentación |
| I043 OPIN | Eliminar | `M:src/components/opin/OPINCard.tsx:1` | ConfirmDialog → deleteOpin | opin / A05 | CONFLICTO | Magic borra array; real soft delete target y semántica legacy a preservar |
| I044 OPIN | Agregar/quitar foto | `M:src/components/opin/OPINComposer.tsx:1` | MediaUploader → setImage | opinmedia / A05/A18 | CONFLICTO | No guardar blob URL ni URL firmada; metadata bucket/path real |
| I045 OPIN | Corazón/reacción | `M:src/components/opin/OPINCard.tsx:1` | toggleOpinReaction | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Magic un contador; real distingue toggleLike y toggleReaction por emoji |
| I046 OPIN | Like separado | `M:src/components/opin/OPINCard.tsx:1` | Sin control separado | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Auditar aunque no exista UI Magic: toggleLike real no debe desaparecer por colapsar contador |
| I047 OPIN | Abrir perfil/preview | `M:src/components/opin/OPINCard.tsx:1` | openProfilePreview / navigate | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Hidratar identidad por backend; uid Firebase no se vuelve uuid |
| I048 OPIN | Abrir comentarios/detalle | `M:src/components/opin/OPINCard.tsx:1` | Link /opin/id | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | Preservar getOpinPostById y métricas incrementViewCount/ incrementProfileClickCount |
| I049 OPIN | Guardar OPIN | `M:src/components/opin/OPINCard.tsx:1` | Sin control Magic | opin / A05 | EXISTE_PARCIAL | opin_saves SQL existe; no API de save encontrada: EXISTE_PARCIAL, no favorito perfil |
| I050 OPIN | Seguir OPIN/autor | `M:src/components/opin/OPINCard.tsx:1` | Sin control directo en tarjeta Magic | opin / A05 | EXISTE_VISUALMENTE_DISTINTO | UI Personas sigue autor; actual feed sigue ID de post; resolver A09 |
| I051 OPIN | Leer comentarios | `M:src/pages/OpinDetail.tsx:1` | opin.comments.filter | opincomment / A05 | EXISTE_VISUALMENTE_DISTINTO | Consulta separada getPostComments, nunca array embebido como DB |
| I052 OPIN | Publicar comentario | `M:src/pages/OpinDetail.tsx:1` | submit → addOpinComment | opincomment / A05 | EXISTE_VISUALMENTE_DISTINTO | Magic 280; real MAX_COMMENT_LENGTH 1200; sanitización y permisos vigentes |
| I053 OPIN | Eliminar comentario propio | `M:src/pages/OpinDetail.tsx:1` | deleteOpinComment | opincomment / A05 | EXISTE_VISUALMENTE_DISTINTO | Esperar confirmación servidor; actual permisos owner |
| I054 OPIN | Eliminar comentario ajeno como dueño post | `M:src/pages/OpinDetail.tsx:1` | Menu own  /  /  opin.authorId me | opincomment / A05 | EXISTE_VISUALMENTE_DISTINTO | CONFLICTO: Supabase deleteComment filtra author_id = actor |
| I055 OPIN | Filtro Siguiendo | `M:src/pages/OpinFeed.tsx:1` | social.following.includes(authorId) | follow / A09 | CONFLICTO | No tratar persisted post IDs como user IDs |
| I056 OPIN | Contacto privado desde OPIN | `M:src/components/opin/OPINCard.tsx:1` | openRequest | request / A08 | EXISTE_PARCIAL | Preservar sendPrivateChatRequestFromOpin contexto y seguridad; alias Supabase pierde metadatos de origen |
| I057 OPIN | Reportar/bloquear OPIN o autor | `M:src/components/opin/OPINCard.tsx:1` | openReport / openBlock | report / A13 | EXISTE_PARCIAL | Reporte OPIN requiere target real; bloquear llama A13, no report mutación genérica |
| I058 Chat salas | Cambiar pestaña/listar salas | `M:src/pages/Chat.tsx:1` | navigate /chat/section | room / A06 | CONFLICTO | /chat/salas hoy coincide con roomId=salas; rutas explícitas deben ir antes |
| I059 Chat salas | Entrar sala | `M:src/pages/Chat.tsx:1` | RoomList Link | room / A06 | CONFLICTO | Magic ocho temas no equivale a roomsData permitidas |
| I060 Chat salas | Leer historial/recibir realtime | `M:src/pages/Chat.tsx:1` | RoomThread MessageList | room / A06 | CONFLICTO | Reusar subscribeToRoomMessages, no autorrespuesta de useChatStore |
| I061 Chat salas | Enviar texto | `M:src/pages/Chat.tsx:1` | ChatComposer.onSend | room / A06 | CONFLICTO | handleSendMessage conserva seguridad, dedup y estados |
| I062 Chat salas | Reintentar fallido | `M:src/pages/Chat.tsx:1` | MessageBubble.onRetry | room / A06 | CONFLICTO | Mismo clientId; sin duplicar INSERT aceptado |
| I063 Chat salas | Responder mensaje/cancelar reply | `M:src/pages/Chat.tsx:1` | onReply / onCancelReply | room / A06 | CONFLICTO | reply_to estructura real con messageId/username/content/type |
| I064 Chat salas | Reaccionar mensaje público | `M:src/pages/Chat.tsx:1` | onReact | room / A06 | CONFLICTO | Emoji Magic no equivale a keys like/dislike/fire/heart/devil; usar mapa explícito |
| I065 Chat salas | Ver normas/ocultar aviso | `M:src/pages/Chat.tsx:1` | RoomThread.setRulesOpen/setRulesDismissed | room / A06 | CONFLICTO | Presentación local; política global sigue vigente |
| I066 Chat salas | Adjuntar/quitar/enviar imagen | `M:src/components/chat/ChatComposer.tsx:1` | useMediaUpload / onSend | media / A18 | EXISTE_VISUALMENTE_DISTINTO | Comprimir y subir antes de sendMessage; conservar draft al fallar; cleanup asset huérfano |
| I067 Chat presencia | Abrir lista/drawer participantes | `M:src/components/chat/ParticipantsList.tsx:1` | RoomThread.setPeopleOpen | presence / A06 | EXISTE_PARCIAL | Mismo selector presencia en xl y móvil |
| I068 Chat presencia | Abrir perfil/invitar participante | `M:src/components/chat/ParticipantsList.tsx:1` | openProfilePreview / openRequest | presence / A06 | EXISTE_PARCIAL | Revalidar disponibilidad y bloqueos al actuar |
| I069 Chat presencia | Online y conteo sala | `M:src/components/chat/ParticipantsList.tsx:1` | participantIds / presence | presence / A06 | EXISTE_PARCIAL | Usar heartbeat/lastSeen reales; no perfiles falsos |
| I070 Chat presencia | Escribiendo público | `M:src/components/chat/ParticipantsList.tsx:1` | useChatStore.typing | presence / A06 | NO_EXISTE | Supabase subscribeToTypingUsers/updateTypingStatus son no-op: NO_EXISTE real en target |
| I071 Chat privado | Listar inbox/abrir hilo | `M:src/components/chat/ConversationList.tsx:1` | Link /chat/privados/id | private / A07 | EXISTE_VISUALMENTE_DISTINTO | Mantener una instancia PrivateChatContext/window |
| I072 Chat privado | Filtro todos/no leídos | `M:src/components/chat/ConversationList.tsx:1` | setFilter | private / A07 | EXISTE_VISUALMENTE_DISTINTO | Unread real boolean, no suma de mensajes |
| I073 Chat privado | Leer historial/paginar/recibir realtime | `M:src/components/chat/ConversationList.tsx:1` | PrivateThread → MessageList | private / A07 | EXISTE_VISUALMENTE_DISTINTO | subscribeToPrivateChatMessages + getPrivateChatMessagesBefore |
| I074 Chat privado | Enviar/reintentar texto | `M:src/components/chat/ConversationList.tsx:1` | ChatComposer → sendMessage | private / A07 | EXISTE_VISUALMENTE_DISTINTO | sendRichPrivateChatMessage RPC y clientId persistente |
| I075 Chat privado | Marcar conversación leída | `M:src/components/chat/ConversationList.tsx:1` | PrivateThread useEffect | private / A07 | EXISTE_VISUALMENTE_DISTINTO | markPrivateInboxConversationRead sólo hilo visible; receipts vía markIncomingMessagesStatus |
| I076 Chat privado | Responder privado | `M:src/components/chat/ConversationList.tsx:1` | replyToId | private / A07 | EXISTE_VISUALMENTE_DISTINTO | Normalizar replyTo objeto; existe migración 028/040 |
| I077 Chat privado | Escribiendo privado | `M:src/components/chat/ConversationList.tsx:1` | typing | private / A07 | EXISTE_VISUALMENTE_DISTINTO | private_typing read/write + cleanup; no random REPLIES |
| I078 Chat privado | Reaccionar mensaje privado | `M:src/components/chat/MessageBubble.tsx:1` | onReact | private / A07 | MOCK_MAGIC_PATTERNS | No endpoint/tabla private_message_reactions encontrada; no escribir message_reactions de salas |
| I079 Chat privado | Marcar conversación favorita | `M:src/components/chat/PrivateThread.tsx:1` | toggleConversationFavorite | favorite / A09 | MOCK_MAGIC_PATTERNS | Sólo saved_profiles favorito persona existe; no mezclar sin contrato específico |
| I080 Chat privado | Imagen privada | `M:src/components/chat/ChatComposer.tsx:1` | media.choose / send | media / A18 | EXISTE_VISUALMENTE_DISTINTO | chat-private ruta conversation/user/message; URL firmada sólo vista, RLS miembro |
| I081 Chat privado | Compartir contacto Instagram/teléfono/otro | `M:src/components/chat/ChatComposer.tsx:1` | onSend({contact}) | contact / A07 | CONFLICTO | No serializar contact arbitrario como texto evitando seguridad; phone real requiere RPC consentimiento |
| I082 Chat privado | Cuenta eliminada/bloqueada: impedir respuesta | `M:src/components/chat/PrivateThread.tsx:1` | blocked/deleted branches | block / A13 | EXISTE_PARCIAL | RLS/membership manda; deleted real no tiene ciclo confirmado |
| I083 Solicitudes | Recibidas/enviadas/listar | `M:src/components/chat/RequestsList.tsx:1` | setTab / requests.filter | request / A08 | EXISTE_PARCIAL | No API completa de enviados encontrada; notificaciones no son sustituto de tabla requests |
| I084 Solicitudes | Enviar con mensaje/origen | `M:src/components/chat/RequestsList.tsx:1` | RequestPrivateModal.send | request / A08 | EXISTE_PARCIAL | Message max200 Magic vs500 real; origen no persistido por alias Supabase |
| I085 Solicitudes | Aceptar/ir a conversación | `M:src/components/chat/RequestsList.tsx:1` | social.acceptRequest | request / A08 | EXISTE_PARCIAL | Usar respond_private_request devuelve chatId, no ensureConversation local |
| I086 Solicitudes | Rechazar | `M:src/components/chat/RequestsList.tsx:1` | setRequestStatus rejected | request / A08 | EXISTE_PARCIAL | respond_private_request persiste rechazo; 040 no inserta notificación de rechazo. No extrapolar de ramas legacy |
| I087 Solicitudes | Cancelar enviada | `M:src/components/chat/RequestsList.tsx:1` | setRequestStatus cancelled | request / A08 | EXISTE_PARCIAL | Sin servicio cancel; no confirmar hasta backend |
| I088 Solicitudes | Reenviar | `M:src/components/chat/RequestsList.tsx:1` | resendRequest | request / A08 | EXISTE_PARCIAL | RPC actual idempotente pending y única pareja; cooldown/expiración sin contrato |
| I089 Solicitudes | Expirar y vence en siete días | `M:src/components/chat/RequestsList.tsx:1` | expiresInDays | request / A08 | EXISTE_PARCIAL | private_requests target no expires_at ni status expired |
| I090 Solicitudes | Solicitud recibida desde modal | `M:src/components/chat/RequestsList.tsx:1` | acceptRequest(pendingReceived.id) | request / A08 | EXISTE_PARCIAL | Igual contrato de aceptación, no bypass |
| I091 Solicitudes | Conversación ya existente | `M:src/components/chat/RequestsList.tsx:1` | ensureConversation / ir chat | request / A08 | EXISTE_PARCIAL | No crear una conversación sólo por leer accepted local |
| I092 Personas | Descubrimiento/listar/reintentar | `M:src/pages/Personas.tsx:1` | visible people filter | people / A09 | EXISTE_PARCIAL | Fuentes Baúl reutilizables, directorio target necesita ingeniería |
| I093 Personas | Buscar nombre/comuna/interés | `M:src/pages/Personas.tsx:1` | setQuery | people / A09 | EXISTE_PARCIAL | Filtrar sólo proyección visible cargada; intereses perfil no persistidos plenamente |
| I094 Personas | Filtro online | `M:src/pages/Personas.tsx:1` | setFilter online | people / A09 | EXISTE_PARCIAL | Presencia real, no lastActive texto |
| I095 Personas | Filtros favoritos/mutuo/siguiendo | `M:src/pages/Personas.tsx:1` | setFilter | people / A09 | EXISTE_PARCIAL | Favorito/interés/follow son dominios distintos; follow falta |
| I096 Personas | Abrir tarjeta/preview/perfil | `M:src/pages/Personas.tsx:1` | PersonCard / ProfilePreview | people / A09 | EXISTE_PARCIAL | No inventar distancia: Magic explícitamente no muestra distancias |
| I097 Personas | Marcar/quitar interés; mostrar match | `M:src/components/personas/RelationActions.tsx:1` | toggleInterest → showMatch | interest / A09 | EXISTE_PARCIAL | Reusar idempotencia set_baul_like sólo si contrato persona=tarjeta se ratifica; likesYou mock nunca autoridad |
| I098 Personas | Agregar/quitar favorito | `M:src/components/personas/RelationActions.tsx:1` | toggleFavorite | favorite / A09 | EXISTE_VISUALMENTE_DISTINTO | Reskin sobre lógica existente |
| I099 Personas | Seguir/dejar de seguir persona | `M:src/components/personas/RelationActions.tsx:1` | toggleFollow | follow / A09 | EXISTE_PARCIAL | Schema opin_follows sí; falta API y lista followers/following reales |
| I100 Personas | Invitar privado desde preview/match | `M:src/components/personas/ProfilePreview.tsx:1` | openRequest | request / A08 | EXISTE_VISUALMENTE_DISTINTO | Reskin sobre lógica existente |
| I101 Perfil público | Cargar perfil/ver como otros | `M:src/pages/PublicProfile.tsx:1` | getPerson / isSelf | profile / A10 | EXISTE_PARCIAL | Resolver /u/me a actor real; getPublicProfileExtended proyección, sin email/phone |
| I102 Perfil público | Fotos principales/miniaturas | `M:src/pages/PublicProfile.tsx:1` | setPhoto | profile / A10 | EXISTE_PARCIAL | photos[] Magic no equivale al avatar único real |
| I103 Perfil público | OPIN del perfil | `M:src/pages/PublicProfile.tsx:1` | opins.filter | profile / A10 | EXISTE_PARCIAL | Actual getter directo Supabase vs feed Firebase: unificar por ingeniería |
| I104 Perfil público | Abrir conversación o solicitud | `M:src/pages/PublicProfile.tsx:1` | navigate / openRequest | profile / A10 | EXISTE_PARCIAL | No getOrCreate automático antes de consentimiento target |
| I105 Perfil público | Like de foto | `M:src/pages/PublicProfile.tsx:1` | togglePhotoLike | photos / A10/A18 | MOCK_MAGIC_PATTERNS | No contrato persistente fotoLike ni álbum; key person:index no ID de media estable |
| I106 Perfil público | Enviar comentario privado | `M:src/pages/PublicProfile.tsx:1` | sendProfileComment | profilecomment / A10 | EXISTE_PARCIAL | Servicio Supabase lanza pending; no usar ProfileComments mock público |
| I107 Perfil propio | Editar alias/comuna/bio/disponibilidad/intereses | `M:src/components/profile/EditProfileModal.tsx:1` | submit → updateProfile | profile / A10 | EXISTE_PARCIAL | name→username, bio→bio; availability/interests/city no columnas permitidas; conservar falso fallo/true; edad no editable en este modal Magic |
| I108 Perfil propio | Guardar/cancelar edición | `M:src/components/profile/EditProfileModal.tsx:1` | simulateRequest → updateProfile | profile / A10 | EXISTE_PARCIAL | updateProfile real retorna false en fallo; await resuelto no basta para toast |
| I109 Perfil propio | Abrir Ajustes/Privacidad/Seguridad | `M:src/components/profile/EditProfileModal.tsx:1` | OwnProfile settingsLinks | profile / A10 | EXISTE_PARCIAL | Navegación local A17 |
| I110 Perfil propio | Subir nueva foto | `M:src/components/profile/PhotoManager.tsx:1` | onComplete → addPhoto | photos / A10/A18 | EXISTE_PARCIAL | Sólo avatar principal real; no álbum nuevo local |
| I111 Perfil propio | Usar foto principal | `M:src/components/profile/PhotoManager.tsx:1` | setMainPhoto + updateProfile avatar | photos / A10/A18 | EXISTE_PARCIAL | Reusar uploadProfilePhotoToSupabase y allowlist propia |
| I112 Perfil propio | Eliminar foto adicional | `M:src/components/profile/PhotoManager.tsx:1` | removePhoto | photos / A10/A18 | EXISTE_PARCIAL | deleteProfilePhoto servicio no implementa álbum; no confirmar borrado remoto |
| I113 Perfil propio | Listar recibidos privados | `M:src/components/profile/ReceivedComments.tsx:1` | receivedComments | profilecomment / A10 | EXISTE_PARCIAL | No fuente Supabase; comentarios hardcoded también en app real |
| I114 Perfil propio | Eliminar recibido | `M:src/components/profile/ReceivedComments.tsx:1` | deleteReceivedComment | profilecomment / A10 | EXISTE_PARCIAL | Falta persistencia/permiso receptor |
| I115 Perfil propio | Reportar/bloquear autor recibido | `M:src/components/profile/ReceivedComments.tsx:1` | openReport / openBlock | profilecomment / A10 | EXISTE_PARCIAL | No hay botón responder en ReceivedComments; seguridad A13; profile-comment aún sin FK de reporte |
| I116 Perfil propio | Favoritos/listar/quitar/abrir perfil | `M:src/components/profile/RelationsList.tsx:1` | toggleFavorite / navigate | favorite / A09 | EXISTE_PARCIAL | Reusar getFavorites y proyección perfiles visible |
| I117 Perfil propio | Seguidores/seguidos/intereses | `M:src/components/profile/RelationsList.tsx:1` | SegmentedTabs | favorite / A09 | EXISTE_PARCIAL | Followers hardcoded Magic; interfaz real sólo parcial |
| I118 Perfil propio | Mis OPIN/editar | `M:src/components/profile/RelationsList.tsx:1` | OwnProfile.setEditingOpin | favorite / A09 | EXISTE_PARCIAL | Preservar A05; no confundir saved/followed |
| I119 Notificaciones | Listar/grupar hoy/antes y reintentar | `M:src/pages/Notifications.tsx:1` | list / groups / retry | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | group y time son derivados de created_at con America/Santiago |
| I120 Notificaciones | No leídas/contador | `M:src/pages/Notifications.tsx:1` | setFilter | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | is_read canónico remoto/040; read_at migraciones iniciales no escoger en UI |
| I121 Notificaciones | Marcar una leída | `M:src/pages/Notifications.tsx:1` | NotificationItem.open/markNotificationRead | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | Esperar persistencia, no setState como autoridad |
| I122 Notificaciones | Marcar todas leídas | `M:src/pages/Notifications.tsx:1` | markAllNotificationsRead | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | IDs cargados no son toda la historia; contrato bulk explícito |
| I123 Notificaciones | Eliminar notificación | `M:src/pages/Notifications.tsx:1` | deleteNotification | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | Tabla RLS delete no verificada en delta; ingenieria certifica |
| I124 Notificaciones | Deep link/volver/detalle | `M:src/pages/Notifications.tsx:1` | NotificationItem.open | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | Validar resource_type/resource_id y permisos; no URL libre de BD |
| I125 Notificaciones | Contenido retirado/stale | `M:src/pages/Notifications.tsx:1` | n.stale | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | Resolver 404/bloqueado; stale no es campo garantizado |
| I126 Notificaciones | Dropdown desktop/campana móvil | `M:src/pages/Notifications.tsx:1` | NotificationsDropdown | notification / A11 | EXISTE_VISUALMENTE_DISTINTO | Misma fuente y registry que página, no segunda suscripción física |
| I127 Ajustes privacidad | Perfil registrado/sólo conversaciones | `M:src/pages/Settings.tsx:1` | setVisibility → autosave | preferences / A12 | EXISTE_PARCIAL | profile_visible es booleano global, no audiencia conversaciones |
| I128 Ajustes privacidad | Fotos adicionales públicas/privadas | `M:src/pages/Settings.tsx:1` | setPhotos | preferences / A12 | EXISTE_PARCIAL | Sin álbum + permisos de audiencia; no seguridad sólo por CSS |
| I129 Ajustes privacidad | Mostrar presencia/reciprocidad | `M:src/pages/Settings.tsx:1` | setPresence | preferences / A12 | EXISTE_PARCIAL | No endpoint/enforcement de hidden o reciprocidad |
| I130 Ajustes privacidad | Mostrar comuna | `M:src/pages/Settings.tsx:1` | setComuna | preferences / A12 | EXISTE_PARCIAL | profile_private_settings.show_comuna existe pero lectura pública no certificada |
| I131 Ajustes privacidad | Recibir comentarios privados | `M:src/pages/Settings.tsx:1` | setComments | preferences / A12 | EXISTE_PARCIAL | Sin schema de profile comments; no toggle efectivo |
| I132 Ajustes privacidad | Fotos selectivas revocables Próximamente | `M:src/pages/Settings.tsx:1` | disabled Switch | preferences / A12 | EXISTE_PARCIAL | Visual explícitamente deshabilitado: NO_EXISTE end to end |
| I133 Ajustes privacidad | Autosave/error/reintentar | `M:src/pages/Settings.tsx:1` | useAutosave.save | preferences / A12 | EXISTE_PARCIAL | No texto Guardado hasta confirmación real |
| I134 Ajustes notificaciones | Activar/desactivar push | `M:src/pages/Settings.tsx:1` | ask/setPerm | push / A12 | EXISTE_PARCIAL | Supabase-first deshabilitado; quitar Simular rechazo/Ya activé falso |
| I135 Ajustes notificaciones | Preferencias solicitudes/mensajes/OPIN/match/reportes | `M:src/pages/Settings.tsx:1` | toggle prefs | push / A12 | EXISTE_PARCIAL | Mapeo a intereses push existentes no es uno a uno |
| I136 Ajustes notificaciones | Resumen semanal por correo | `M:src/pages/Settings.tsx:1` | prefs.email | push / A12 | NO_EXISTE | No job/email semanal encontrado; NO_EXISTE |
| I137 Seguridad | Verificar selfie | `M:src/pages/Settings.tsx:1` | setVerifying pending | verify / A14 | CONFLICTO | No captura de selfie: backend real verifica conexiones/actividad |
| I138 Seguridad | Estado insignia verificado | `M:src/pages/Settings.tsx:1` | user.verified | verify / A14 | CONFLICTO | No reinterpretar significado real ni permitir cliente set verified |
| I139 Seguridad | Cambiar contraseña | `M:src/pages/Settings.tsx:1` | toast éxito | recovery / A02 | EXISTE_PARCIAL | Reusar resetPassword; corregir callback y no falso email |
| I140 Seguridad | Listar dispositivos/ubicación/último uso | `M:src/pages/Settings.tsx:1` | activeSessions | sessions / A14 | MOCK_MAGIC_PATTERNS | Hardcoded; getCurrentSession no devuelve inventario de dispositivos |
| I141 Seguridad | Cerrar sesión ajena | `M:src/pages/Settings.tsx:1` | setSessions filter | sessions / A14 | MOCK_MAGIC_PATTERNS | No API de revocación individual existente; no toast éxito |
| I142 Bloqueo | Bloquear desde OPIN/chat/perfil | `M:src/components/safety/BlockDialogs.tsx:1` | social.block | block / A13 | EXISTE_PARCIAL | Reusar blockUser; cancelPendingWith de Magic es sólo memoria |
| I143 Bloqueo | Listar bloqueados | `M:src/components/safety/BlockDialogs.tsx:1` | Settings BlockedSection | block / A13 | EXISTE_PARCIAL | subscribeToBlockedUsers devuelve IDs → proyección pública segura |
| I144 Bloqueo | Desbloquear/cancelar diálogo | `M:src/components/safety/BlockDialogs.tsx:1` | unblock / onClose | block / A13 | EXISTE_PARCIAL | Confirmar persistencia antes de reactivar interacción |
| I145 Reportes | Elegir motivo/detalles/evidencia | `M:src/components/safety/ReportWizard.tsx:1` | setReason/setDetail/setIncludeEvidence | report / A13 | EXISTE_PARCIAL | No perder contexto de target ni datos privados |
| I146 Reportes | Adjuntar evidencia | `M:src/components/safety/ReportWizard.tsx:1` | setAttached | report / A13 | EXISTE_PARCIAL | Flag visual sin archivo/upload; contrato storage/evidencia falta |
| I147 Reportes | Enviar caso/ver estado/dedup | `M:src/components/safety/ReportWizard.tsx:1` | submit → submitReport | report / A13 | EXISTE_PARCIAL | Persistir reason/details y usar id real, no número aleatorio ni reports map |
| I148 Reportes | Reportar usuario/mensaje público/privado | `M:src/components/safety/ReportWizard.tsx:1` | ReportTarget | report / A13 | EXISTE_PARCIAL | reportService soporta FK usuario/message/private_message; mapear IDs tipados |
| I149 Reportes | Reportar OPIN/comentario/foto/media/Esencia | `M:src/components/safety/ReportWizard.tsx:1` | ReportTarget tipos | report / A13 | EXISTE_PARCIAL | Sin FK tipada en reports; no targetId genérico como reported_user_id |
| I150 Reportes | Reportar y bloquear | `M:src/components/safety/ReportWizard.tsx:1` | alsoBlock | report / A13 | EXISTE_PARCIAL | Dos resultados independientes; no confirmar ambos si sólo uno funciona |
| I151 Cuenta | Advertencia/consecuencias/consentir | `M:src/components/settings/DeleteAccountFlow.tsx:1` | setStep / setUnderstood | delete / A15 | MOCK_MAGIC_PATTERNS | Presentación reutilizable pero reglas de retención no certificadas |
| I152 Cuenta | Reautenticar contraseña | `M:src/components/settings/DeleteAccountFlow.tsx:1` | reauth | delete / A15 | MOCK_MAGIC_PATTERNS | Magic acepta cualquier 8+ excepto error1234 |
| I153 Cuenta | Programar eliminación 30 días | `M:src/components/settings/DeleteAccountFlow.tsx:1` | confirm → scheduleDeletion | delete / A15 | MOCK_MAGIC_PATTERNS | Sólo fecha en estado React |
| I154 Cuenta | Cancelar eliminación | `M:src/components/settings/DeleteAccountFlow.tsx:1` | Settings.cancelDeletion | delete / A15 | MOCK_MAGIC_PATTERNS | Sin API persistente |
| I155 Cuenta | Simular fin periodo/cuenta eliminada | `M:src/components/settings/DeleteAccountFlow.tsx:1` | signOut / navigate | delete / A15 | MOCK_MAGIC_PATTERNS | Eliminar control demo; logout no borra ni anonimiza |
| I156 Media transversal | Elegir/validar imagen | `M:src/components/media/MediaUploader.tsx:1` | useMediaUpload.choose | media / A18 | CONFLICTO | Magic image/* y texto HEIC, real acepta sólo JPEG/PNG/WebP |
| I157 Media transversal | Comprimir/preview | `M:src/components/media/MediaUploader.tsx:1` | compressedKB / createObjectURL | media / A18 | CONFLICTO | Número se limita sin compresión real; usar compressSupabaseImage |
| I158 Media transversal | Upload/progreso/reintentar/cancelar/quitar | `M:src/components/media/MediaUploader.tsx:1` | upload/cancel/reset | media / A18 | CONFLICTO | Archivo real; SDK no ofrece progreso fino en fachada actual: usar indeterminado |
| I159 Media transversal | Refrescar URL/error imagen | `M:src/components/media/MediaUploader.tsx:1` | MessageBubble.imgError | media / A18 | CONFLICTO | Persistir bucket/path; refreshSignedMediaUrl y fallback; revocar objectURL |
| I160 PWA | Mostrar/cerrar banner | `M:src/components/pwa/InstallPrompt.tsx:1` | sessionStorage dismissed | pwa / A19 | DUPLICADO | Preferencia de sesión válida; no producto backend falso |
| I161 PWA | Instalar Android | `M:src/components/pwa/InstallPrompt.tsx:1` | setTimeout toast | pwa / A19 | DUPLICADO | Usar deferredPrompt y userChoice; no éxito después de 1100ms |
| I162 PWA | Guía iOS | `M:src/components/pwa/InstallPrompt.tsx:1` | setPlatform | pwa / A19 | DUPLICADO | Conservar instrucciones, detectar instalado real |
| I163 Admin | Abrir moderación según rol | `M:src/pages/Admin.tsx:1` | RequireModerator | admin / A16 | EXISTE_PARCIAL | Prop role no autoriza; actual sólo admin/administrator |
| I164 Admin | Reportes filtrar/seleccionar/marcar revisión | `M:src/pages/Admin.tsx:1` | ReportsPanel | admin / A16 | EXISTE_PARCIAL | getAllReports/updateReportStatus; estados nuevo/en-revision/resuelto mapeados |
| I165 Admin | Aplicar decisión/sanción/retirar contenido | `M:src/pages/Admin.tsx:1` | apply | admin / A16 | EXISTE_PARCIAL | setReports no sanciona; orquestación backend atómica no demostrada |
| I166 Admin | Tickets listar/seleccionar/responder/cerrar | `M:src/pages/Admin.tsx:1` | TicketsPanel.send | admin / A16 | EXISTE_PARCIAL | ticketService.getAllTickets/getTicketMessages/sendTicketMessage/updateTicketStatus |
| I167 Admin | Adjuntos de tickets | `M:src/pages/Admin.tsx:1` | PaperclipIcon | admin / A16 | EXISTE_PARCIAL | Sólo representación; no upload evidencia certificado |
| I168 Admin | Pausar sala/modo lento | `M:src/pages/Admin.tsx:1` | RoomsPanel.setSlow/setPaused | admin / A16 | EXISTE_PARCIAL | Sin API equivalente verificada: gap de ingeniería |
| I169 Admin | Enviar aviso general | `M:src/pages/Admin.tsx:1` | SystemPanel social.addNotification | admin / A16 | EXISTE_PARCIAL | Usar admin_broadcast_system_notification; Magic sólo notifica usuario local |
| I170 Shell/sistema | Navegar cinco áreas desktop/móvil/menú cuenta | `M:src/components/layout/AppShell.tsx:1` | NAV_ITEMS / accountItems | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | Ahora, OPIN, Chat, Personas, Perfil; ocultar bottomnav sólo en hilo |
| I171 Shell/sistema | Back seguro/404/sección inválida | `M:src/components/layout/AppShell.tsx:1` | BackLink / Chat.SECTIONS | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | No redirigir destino arbitrario; conservar alias |
| I172 Shell/sistema | Offline/reconectando/eliminación pendiente | `M:src/components/layout/AppShell.tsx:1` | SystemBanners | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | network/deletionDate de props en Magic, usar estados reales soportados |
| I173 Shell/sistema | Skeleton/error/vacío/reintento transversal | `M:src/components/layout/AppShell.tsx:1` | usePageData | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | No exportar controles prototype ni retry timer |
| I174 Shell/sistema | Abrir galería de sistema | `M:src/components/layout/AppShell.tsx:1` | internalGallery | nav / A17 | EXISTE_VISUALMENTE_DISTINTO | Dev-only sin ruta productiva |

### Estados, errores, reintentos y ownership

- Lectura: idle/loading/populated/empty/error separados. Los servicios de presencia/inbox y algunas suscripciones actuales tragan errores o emiten `[]`; una fachada de ingeniería debe exponer error/reconnecting antes de que Lovable pueda distinguir vacío real de fallo. No afirmar que esa fachada ya existe.
- Escritura: pending bloquea doble envío; success sólo después de confirmación; failure conserva draft. Reintentar mensajes conserva `clientId`, correlaciona INSERT/eco realtime y no duplica mensaje. No inferir delivered/read por estar online.
- Navegación/autorización: no usuario/guest→gate según política existente, hidratación→pending, miembro ajeno/bloqueado→forbidden, entidad borrada→notfound/stale. No esconder un permiso denegado como listado vacío si se conoce el error.
- Upload: validar/comprimir/preview/subir/fallo/reintento; avatar80 KiB y resto140 KiB. No guardar objectURL ni signedURL caducable como referencia persistente. Cancelar la UI no garantiza abortar upload SDK; no prometer rollback sin ingeniería.
- Multipaso y operaciones compuestas: reportar+bloquear, guardar perfil+teléfono, sancionar+cerrar caso pueden tener éxito parcial; presentar resultados reales por operación. Nada de toasts globales basados en timers.
- Ownership: una sola instancia de sesión, hilo privado, heartbeat y store de notificaciones; al navegar/desmontar, cada suscripción dispone su cleanup. No `setTimeout` para fabricar red/receipts. Timers visuales (transiciones, esconder toast) y debounce no son mocks de backend por sí solos.

Las ausencias de API y conflictos B01–B12 siguen abiertos; esta trazabilidad no constituye certificación end to end del producto ni del ZIP.

## 11. Mocks, duplicaciones y falsos positivos

| Magic archivo | Simulación / comportamiento | Equivalente real | Reemplazo/adapter | Acción Lovable | Clase |
| --- | --- | --- | --- | --- | --- |
| `M:src/contexts/SessionContext.tsx:1` | ME estático; signIn(email) no valida password; register no backend; role por prop; updateProfile en memoria; deletionDate local | Auth real sí; borrado diferido no | AuthContext/SupabaseAuthProvider; A02/A15 | Descartar provider y reautenticación demo; jamás usar para autorizar | DUPLICADO |
| `M:src/contexts/SocialContext.tsx:1` | getPerson people[]; isMatch desde likesYou; block cancela requests en memoria; report añade notificación local | Parcial | Baúl/favorites/block/report reales + A08/A09/A13 | Descartar agregado de prototipo; no segundo store fuente de verdad | DUPLICADO |
| `M:src/hooks/social/useOpinStore.ts:1` | Seed posts, comentarios embebidos, toggle contador, create/update/delete local | Sí OPIN completo legacy | opinService; target cutover CH-01 | Conservar presentación, retirar mutaciones React de producto | DUPLICADO |
| `M:src/hooks/social/useChatStore.ts:1` | rooms/chats seed; REPLIES aleatorias; setTimeout sent/delivered/read/typing; upload interval; favorite de conversación | Sí chat/receipts; no reacción privada/favorite hilo | ChatPage/PrivateChatContext/socialService + A06/A07 | Eliminar autorrespuestas y timers de entrega, progreso falso y ensureConversation local | DUPLICADO |
| `M:src/hooks/social/useInboxStore.ts:1` | requests/notifications seed; status/expiry local, no RPC; mark/read/delete local | Sí send/respond/notificaciones; ciclo requests parcial | A08/A11 + RPC existentes | Persistir sólo vía puertos reales; no inventar expiración ni enviado historial | DUPLICADO |
| `M:src/hooks/social/useRelations.ts:1` | Favoritos/seguidos/intereses/blocks arrays; followers fijo; photoLikes local | Favorito/interés/Baúl/bloqueo sí; follows/likes foto incompletos | A09/A13 | Separar dominios y descartar seeds | DUPLICADO |
| `M:src/hooks/social/useSafetyStore.ts:1` | CA-aleatorio, report map, comentarios privados/fotos en useState | Reportes/avatars sí; comments/álbum no | A10/A13/A18 | Caso UUID servidor; no anunciar guardado local como backend | MOCK_MAGIC_PATTERNS |
| `M:src/data/people.ts:1` | Personas/edades/comunas/online/likesYou/deleted hardcoded | Baúl/profiles/presencia | A09/A10 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/opins.ts:1` | Posts, reacciones, timestamps, expiresIn y comentarios hardcoded | OPIN real y Esencias separadas | A04/A05 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/rooms.ts:1` | Salas/participantes/conversación hardcoded | Catálogo consolidado + chat real | A06 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/inbox.ts:1` | Conversaciones, mensajes, notificaciones y requests hardcoded | Privados y notification registry | A07/A08/A11 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/profile.ts:1` | Fotos, likes, recibidos, seguidores y sesiones/dispositivos/ubicaciones hardcoded | Avatar/favoritos parcial; sesiones y álbum no | A09/A10/A14 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/admin.ts:1` | Casos/tickets/sanciones/counters hardcoded | Admin/tickets/moderación reales | A16 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/advisor.ts:1` | Respuestas/keywords/conversión estáticas | Guía onboarding temática, no AI libre | A01 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/config.ts:1` | Plazos/límites/comunas definen promesas no certificadas (requests7d, deletion30d, HEIC texto uploader) | Valores existentes no todos equivalentes | Contrato por dominio; comunas reales src/config/comunas | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/images.ts:1` | Demo imagery generada, ocho retratos usados como personas | Media de usuarios reales | A18; public assets decorativos aprobados | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/intents.ts:1` | Seis categorías UI no equivalentes a taxonomía actual | OPIN/Baúl reales con otras categorías | A05/A09 | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/data/legal.ts:1` | Textos legales estáticos del prototipo | Normas reales parcial | A03, revisión contenido dueño | Retirar de datos productivos; conservar sólo constantes/taxonomía/texto ratificados | MOCK_MAGIC_PATTERNS |
| `M:src/utils/advisor.ts:1` | scriptedAdvisor keyword scoring + timer700; sin API | Guía temática sí, AI pública libre no | A01 | Eliminar keyword adapter como supuesto AI productivo | MOCK_MAGIC_PATTERNS |
| `M:src/utils/simulate.ts:1` | simulateRequest(ms,fail) + uid/nowLabel simulados | Servicios reales con errores | A02–A18 | No importar en producto; no usar UID aleatorio como ID de DB | NO_APORTA |
| `M:src/hooks/usePageData.ts:1` | dataState por prop y retry→populated en900ms | Carga de datos real parcial | Puertos con loading/error | Reintentar consulta real sin timer de éxito | NO_APORTA |
| `M:src/contexts/PrototypeContext.tsx:1` | Network/dataState/theme por props | ThemeContext y estado conexión real | A17 | Descartar flags demo; conservar tokens visuales | DUPLICADO |
| `M:src/hooks/useMediaUpload.ts:1` | compressedKB recortado sin comprimir; blob URL; interval progreso; no Storage | Sí compresión/upload Supabase real | A18 | Reemplazar hook simulado; estados visuales reutilizables | DUPLICADO |
| `M:src/pages/Settings.tsx:1` | Autosave timer; push granted simulado; verificación sin selfie; contraseña toast; activeSessions; cierre por array; eliminación demo | Preferencias/auth/verificación parcial | A12/A14/A15 | Quitar simuladores, activar sólo capacidades reales | MOCK_MAGIC_PATTERNS |
| `M:src/components/settings/DeleteAccountFlow.tsx:1` | Acepta cualquier password 8+ salvo error1234; fecha30 días sin job | No ciclo real equivalente | A15 | UI cerrada hasta backend; no promesas de anonimización | MOCK_MAGIC_PATTERNS |
| `M:src/pages/auth/Login.tsx:1` | Timers/red y errores por strings o query; login/registro/sent/done sin SDK real | Auth real sí; callback recovery incompleto | A02 | Usar useAuth y supabaseAuthService, comprobar boolean/{error} | MOCK_MAGIC_PATTERNS |
| `M:src/pages/auth/Register.tsx:1` | Timers/red y errores por strings o query; login/registro/sent/done sin SDK real | Auth real sí; callback recovery incompleto | A02 | Usar useAuth y supabaseAuthService, comprobar boolean/{error} | MOCK_MAGIC_PATTERNS |
| `M:src/pages/auth/RecoverPassword.tsx:1` | Timers/red y errores por strings o query; login/registro/sent/done sin SDK real | Auth real sí; callback recovery incompleto | A02 | Usar useAuth y supabaseAuthService, comprobar boolean/{error} | MOCK_MAGIC_PATTERNS |
| `M:src/pages/auth/ResetPassword.tsx:1` | Timers/red y errores por strings o query; login/registro/sent/done sin SDK real | Auth real sí; callback recovery incompleto | A02 | Usar useAuth y supabaseAuthService, comprobar boolean/{error} | MOCK_MAGIC_PATTERNS |
| `M:src/pages/Admin.tsx:1` | Sanción sólo resuelve caso local; tickets state; slow/paused locales; broadcast sólo propio | Admin persistente parcial | A16 | Reskin admin real; no copiar handlers demo | DUPLICADO |
| `M:src/components/pwa/InstallPrompt.tsx:1` | Toast instalación por timeout; sessionStorage dismissed | Sí beforeinstallprompt/appinstalled existente | A19 | Descartar instalación simulada; sessionStorage de dismiss sí válido | DUPLICADO |
| `M:src/contexts/ConsentContext.tsx:1` | localStorage categorías; no gate de trackers | No equivalente completo | A03 | Persistencia local es válida para consentimiento UI; agregar enforcement por ingeniería | EXISTE_PARCIAL |
| `M:src/pages/SystemGallery.tsx:1` | Galería de estados/controles internos | No valor productivo de backend | Galería dev-only | No exponer /sistema en producción | NO_APORTA |
| `M:src/pages/PublicProfile.tsx:1` | Likes de fotos por person:index; comentario privado en memoria; presencia fixture | Avatar/perfil/favorito reales, álbum no | A10 | No tratar índices de foto como IDs persistentes | MOCK_MAGIC_PATTERNS |

### Detecciones negativas: no todo timer o storage es mock

- No se encontró SDK/backend Supabase/Firebase, cliente de API de negocio ni autenticación real en el ZIP; los servicios reales están en el repositorio. `AdvisorAdapter.ask` es sólo una interfaz cuyo default es scriptedAdvisor.
- El estado de producto Magic vive mayoritariamente en React; no se encontró persistencia de chats/OPIN/perfiles en localStorage/sessionStorage. Lo encontrado es consentimiento cookies en localStorage e instalación dismiss en sessionStorage. No inventar que Magic implementa un backend localStorage.
- Personas explícitamente evita distancias exactas; no se encontró contador de kilómetros ni geolocalización real en Magic. Las comunas siguen siendo fixtures. No atribuirle una falsa distancia que no presenta.
- Admin muestra contadores derivados de casos seed y un ticket abierto literal; no se encontró panel real de analítica de negocio en el ZIP. No confundir el admin real (que sí tiene analytics) con ese prototipo.
- PWA del ZIP declara claramente que la instalación es simulada; la app real tiene manifest, iconos y beforeinstallprompt. Reutilizar infraestructura real, no copiar la simulación.
- No copiar tokens de autorización, role de props ni passwords demo. Ninguna prueba UI Magic valida RLS, JWT, membresía ni propiedad.

### Placeholders encontrados en la aplicación real

La jerarquía funcional no convierte cada archivo real en funcionalidad confiable. `src/components/profile/ProfileComments.jsx` también contiene initialComments hardcoded y añade comentarios sólo a React; sus reacciones abren ComingSoon. `getPublicProfileExtended` retorna `friendsPreview:[]` y varios contadores cero fijos en Supabase. `supabasePresenceService` contiene typing público no-op. `supabasePrivateChatService` contiene sendProfileComment y group invite pendientes, private match state no-op. Las métricas/guards/services existentes deben conservarse según su contrato, pero estos placeholders se marcan como deuda y no como backend productivo terminado.

`supabaseOpinService.getPersistedFollowedOpinPostIds→[]`, savePersistedFollowedOpinPostIds→false y otras funciones server-only/stable-post vacías no implementan follow/save de producto. No invocar sus nombres como prueba de soporte.

## 12. Archivos y dominios que Lovable no debe tocar

| Archivo/ruta | Responsabilidad protegida | Regla |
| --- | --- | --- |
| supabase/** | Todas las migraciones 001–040 presentes, preflight, RLS, funciones, triggers, publicaciones y grants; 039 no está en inventario | CH-01 exclusivamente |
| scripts/ch01*; CH01*; CHACTIVO_CH01*; docs/CH01*; tests/e2e/ch01-a5/**; tests/ch01* | Maquinaria/evidencia/baseline de CH-01, manifiestos y fixtures | CH-01 exclusivamente |
| src/config/supabase.js; src/config/authProvider.js; src/config/firebase.js; .env* | Selección backend, cliente, identidad y credenciales | Ingeniería backend; no copiar configuración ZIP |
| src/contexts/AuthContext.jsx; SupabaseAuthProvider.jsx; PrivateChatContext.jsx | Sesión/hidratación/guest/rol y ciclo privado | Ingeniería; Lovable sólo consume useAuth/usePrivateChat |
| src/routing/**; src/App.jsx; src/config/rooms.js; src/utils/communityPolicyGuard.js | Guards y router, catálogo/acceso real, política comunitaria | Ingeniería integra rutas aprobadas después de resolver B04 |
| src/services/** | Interfaces confiables/validadas y ramas legacy en transición | Prohibida edición por Lovable, incluso para eludir fallo; sólo importar interfaz aprobada |
| src/services/supabasePrivateChatService.js notificationSubscriptionRegistry | Canal por usuario con refcount y lifecycle | No copiar/duplicar ni crear segundo registry |
| src/services/supabaseProfileService.js pickProfileFields; mapSupabaseProfileToAppUser | Allowlist y protección de campos privilegiados | Ingeniería; UI no asigna is_premium/role/verified |
| src/services/supabaseBaulService.js; src/services/supabaseOpinService.js; src/services/supabaseChatService.js | Adapters de datos y persistencia; no regenerar a partir de Magic | Ingeniería/CH-01 |
| src/utils/*safety*; src/services/*Safety*; src/services/antiSpamService.js; moderation*; sanctions*; src/utils/listenerMonitor.js | Seguridad, antispam, moderación, métricas de listeners | Preservar imports y ejecución de handlers existentes |
| src/contexts/ThemeContext.jsx; src/config/chactivoBrandTokens.js; src/index.css; tailwind.config.js; index.html | Única fuente de tema/marca y CSS global, bootstrap | Ingeniería resuelve B12; Lovable nuevo CSS con scope, sin overwrite global |
| package.json; lockfiles; vite.config.*; tsconfig*; firebase.json; firestore.rules; storage.rules; functions/**; public/manifest.json; public/*sw* | Dependencias/toolchain, backend y despliegue/PWA | Ingeniería; cero instalaciones/cambios de infraestructura por Lovable |
| tests/** existentes | Contratos, tests seguridad/migración/regresión | No borrar/debilitar para pasar build; nuevos tests UI sólo en scope chat2 aprobado |
| src/pages/ChatPage.jsx; src/pages/OpinFeedPage.jsx; src/pages/OpinComposerPage.jsx; src/pages/AdminPage.jsx | Handlers/effects actuales, validación e invariantes entrelazados en JSX | No reemplazar archivo completo. Ingeniería extrae o envuelve controladores; reskin de JSX requiere revisión delimitada |

### Área de edición permitida en una futura implementación

Únicamente archivos nuevos de presentación en `src/components/chat2/**`, `src/pages/chat2/**`, `src/styles/chat2.css` y assets decorativos aprobados en `public/chat2/**`. Pruebas UI nuevas en `tests/chat2/**` si ingeniería habilita el runner existente. Adapters puros nuevos sólo bajo `src/adapters/chat2/**`, con interfaces A01–A19 ya entregadas; no SDK, queries, RPC nuevos, schema selection, timers de backend ni fallback Firebase. No se autoriza sobrescribir carpetas existentes homónimas por copiar el ZIP.

La conexión de esas páginas al router real, las extracciones de hooks/controladores y los puertos faltantes pertenecen a ingeniería y deben tener diff independiente. Antes de esa conexión, una galería/story visual aislada sólo es evidencia de diseño, no funcionalidad terminada. No publicar mocks como app real.

En esta auditoría no se modificó ninguna de estas rutas ni se creó código de producto. Los cambios concurrentes detectados pertenecen al baseline observado, no al trabajo de auditoría. Nunca reset/checkout/clean/stash/merge/revert cambios de CH-01.

## 13. Brief consolidado para Lovable

Implementar la **presentación** aprobada CHATACTIVO 2 dentro de la aplicación existente, preservando interfaces, reglas y persistencia reales. No sustituir la aplicación por el template Magic. Esta auditoría entrega contratos propuestos y bloqueos; **no autoriza todavía un build funcional completo conectado a producción**. Veredicto `CHAT2_MAGIC_TO_REAL_INTEGRATION_AUDIT_PARTIAL`. La preparación visual puede hacerse con puertos entregados y estados honestos; los flujos bloqueados no se anuncian terminados.

Fuente visual aprobada: ZIP `be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip`, SHA256 `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730`. Usar páginas/componentes y CSS de ese ZIP para jerarquía, espaciado, navegación y aspecto, no sus providers/stores/datos/manifests como negocio. El repo real (HEAD `4634076a547962c3584cf1a09f1ac8c967cacffd` más cambios locales) es autoridad de funcionalidad; CH-01 es autoridad backend.

### Orden de trabajo

1. Ingeniería congela y certifica contrato CH-01 real (B01), resuelve corpus/identidad OPIN (B02), consentimiento de privados (B03), acceso público/guest y catálogo (B04), registro/recovery (B05/B09). Publica interfaces y matriz supported/unsupported. Ninguno de estos cambios corresponde a Lovable.
2. Lovable adapta tokens y primitives con scope chat2, marca ya existente, shell desktop/móvil, formularios, cards/listas, overlays accesibles y estados. Puede portar JSX presentacional; no instalar paquetes del ZIP ni introducir TypeScript por accidente. Mantener toast/iconos/toolchain existentes.
3. Ingeniería entrega contenedores y puertos A01–A19 descritos en la sección 8. Lovable consume datos/callbacks y sólo crea mappers puros expresamente definidos. Ningún puerto faltante se resuelve añadiendo query/RPC/Firebase desde un componente.
4. Por vertical: Auth → shell/Ahora → OPIN → salas → privados/solicitudes → Personas/perfiles → notificaciones → ajustes/seguridad. Admin se reskinea por separado conservando panel confiable. Conexión de rutas y desmontaje del shell/window anterior pertenece a ingeniería, para no montar dos infraestructuras.
5. Ejecutar aceptación en local y luego entorno controlado con backend CH-01 certificado. Los fixtures visuales no son evidencia de persistencia ni de autorización. No publicar páginas demo de recovery, eliminación, sesiones o instalación como producto terminado.

### Funcionalidad que debe conservarse

- AuthContext/useAuth, SupabaseAuthProvider, decisión protected-route pending/allowed/redirect, política comunitaria/edad/invitado, selección backend y allowlist de profile patches.
- OPIN: límites de creación, sanitización/seguridad, CRUD, status, likes/reacciones/comentarios, follow de post actual, métricas, corpus y timestamps. Mantener branch legacy sin ampliarlo; nuevo CHAT2 Supabase no se conecta a Firebase para evadir B02.
- ChatPage/controladores de send/retry/reply/reaction, guard de salas, antispam/moderación, clientId, paginación, listeners/presencia. UI Magic no autorresponde.
- PrivateChatContext, persistence/RPC privado, receipts, typing, consentimiento de compartir contacto, notificationSubscriptionRegistry, favorito perfil, Baúl interés/match, bloqueos y reportes reales.
- Storage de avatares y fotos OPIN/chat, compresión real, signed URL refresh, paths/MIME/bytes, PWA real. Preservar servicios de tickets/sanciones/notificaciones del servidor.

### Arquitectura de conexión

```text
App/guards/providers reales (ingeniería, protegidos)
  → contenedor/controlador real o puerto aprobado (ingeniería)
    → mapper puro Axx (Lovable sólo si ya existe interfaz estable)
      → vista CHAT2 con props/callbacks (Lovable)
        → intención UI → callback real → servicio existente → backend CH-01
```

No BrowserRouter/Auth/Theme/PrivateChatProvider adicional. No SocialProvider/SessionProvider/PrototypeProvider del ZIP. Nada de state local como autoridad de perfil/chat/OPIN/permisos. Estado local sólo para draft, selección, modal, menú o transición pendiente. Las mutaciones retornan éxito explícito o error; si un servicio devuelve `{error}` o `false` se trata como fallo. La vista no escoge backend ni nombres de tablas.

Leer los contratos completos en la sección 7 (datos) y la sección 8 (adapters) (entidades requeridas y adicionales) y el mapa de cada interacción en la sección 10 (interacciones). Los adapters no implementados se etiquetan propuestos; no asumir disponibilidad por sus nombres.

### Plan de archivos por pantalla

Las fuentes Magic, fuentes reales, servicios y adapters de cada destino están en las secciones 5 y 6. Esta tabla añade los archivos de presentación propuestos y los tests de aceptación (sección 14). No son archivos creados por la auditoría ni permiso de sobrescritura. Router, extracción de controladores y puertos faltantes pertenecen a ingeniería.

| Destino target | Puede crear/modificar Lovable | No modificar | Aceptación | Riesgo |
| --- | --- | --- | --- | --- |
| / | src/pages/chat2/LandingChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/LandingPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T15 | ALTO |
| /entrar | src/pages/chat2/LoginChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/AuthPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T02 | ALTO |
| /crear-cuenta | src/pages/chat2/RegisterChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/AuthPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T02 | ALTO |
| /recuperar | src/pages/chat2/RecoverPasswordChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/services/supabaseAuthService.js (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T02 | ALTO |
| /restablecer | src/pages/chat2/ResetPasswordChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/services/supabaseAuthService.js (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T02 | ALTO |
| /legal → /legal/terminos; /legal/:slug | src/pages/chat2/LegalChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/CommunityPolicyPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T15 | ALTO |
| /ahora | src/pages/chat2/AhoraChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/LobbyPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T03 | ALTO |
| /opin | src/pages/chat2/OpinFeedChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/OpinFeedPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T04 | ALTO |
| /opin/:opinId | src/pages/chat2/OpinDetailChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/opin/OpinCommentsModal.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T04 | ALTO |
| /chat → /chat/salas | src/pages/chat2/ChatChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/App.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T05 | ALTO |
| /chat/salas; /chat/salas/:threadId | src/components/chat2/RoomThread.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/ChatPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T05 | ALTO |
| /chat/privados; /chat/privados/:threadId | src/components/chat2/PrivateThread.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/chat/PrivateChatWindowV2.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T06/T11 | ALTO |
| /chat/solicitudes; /chat/solicitudes/:threadId | src/components/chat2/RequestsList.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/chat/PrivateChatRequestModal.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T07 | ALTO |
| /personas | src/pages/chat2/PersonasChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/baul/BaulSection.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T08 | ALTO |
| /u/:personId (incluye /u/me) | src/pages/chat2/PublicProfileChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/ProfileViewPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T09/T11 | ALTO |
| /perfil | src/pages/chat2/OwnProfileChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/ProfilePage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T09/T11 | ALTO |
| /notificaciones | src/pages/chat2/NotificationsChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/notifications/NotificationsPanel.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T10 | ALTO |
| /ajustes; /ajustes/privacidad | src/pages/chat2/SettingsChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/lobby/AjustesModal.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T12/T15 | ALTO |
| /ajustes/notificaciones | src/pages/chat2/SettingsChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/notifications/NotificationInterestsMenu.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T12/T15 | ALTO |
| /ajustes/bloqueados | src/pages/chat2/SettingsChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/services/blockService.js (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T12 | ALTO |
| /ajustes/seguridad | src/pages/chat2/SettingsChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/services/verificationService.js (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T12 | ALTO |
| /ajustes/cuenta | src/components/chat2/DeleteAccountFlow.jsx + src/components/chat2/**; src/styles/chat2.css | src/contexts/SupabaseAuthProvider.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T12 | ALTO |
| /cuenta-eliminada | src/pages/chat2/SystemPagesChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/App.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T12 | ALTO |
| /admin | src/pages/chat2/AdminChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/pages/AdminPage.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T13 | ALTO |
| /sistema (internalGallery=true) | src/pages/chat2/SystemGalleryChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/components/ui/button.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + dev-only no producción | BAJO |
| *; sección/ID inválido | src/pages/chat2/SystemPagesChat2.jsx + src/components/chat2/**; src/styles/chat2.css | src/App.jsx (lógica/efectos) + providers/services/routing/supabase/** | T01/T14 + T01 | MEDIO |

### Diseño responsive, móvil, tema y accesibilidad

- Conservar Inter, jerarquía y paletas del ZIP: brand claro `#1762F0`, navy `#18202F`, accent `#FF2D95`, superficies y tokens dark reales del CSS Magic. No sustituir marca por recursos nuevos si el repo ya los tiene. Tema claro/oscuro consume un solo ThemeContext; corregir default/boot por ingeniería antes de exigir persistencia dark.
- Breakpoints del diseño: sm640 para diálogo/hoja, md768 para nav desktop y dos paneles de chat, lg1024 para distribución amplia, xl1280 para participantes laterales y grids. Validar 360/390/768/1024/1440 sin asumir que CSS estático ya pasó QA visual.
- Header desktop64px, móvil56px; bottomnav68px + safe-area. Cinco entradas: Ahora, OPIN, Chat, Personas, Perfil. En hilo móvil ocultar shell móvil/bottomnav y ofrecer volver a lista; no montar lista e hilo en overlays que oculten teclado/composer. Chat móvil pantalla completa, desktop lista340/360px y participantes280px en xl; el min-height480 actual del ZIP necesita prueba en dispositivos bajos/teclado abierto.
- Landing tiene 100vh/svh/dvh y overlay del asesor acotado max46dvh/420px. Verificar que viewport corto, zoom y teclado no corten formulario, legales ni aviso cookies; permitir scroll de contenido si hace falta accesibilidad. No blindar overflow hidden como regla de producto.
- Modal/hoja: scroll interno, foco atrapado, Escape salvo operación crítica, retorno de foco, fondo inert, labels de campos/errores y aria-live de operaciones. El Modal Magic no tiene focus trap completo: adaptar Radix existente. Respetar reduced-motion.
- Skeleton, vacío, error, no autorizado, perfil borrado/bloqueado, expirado real, offline y reconnect se derivan de fuente real. No renderizar fixtures por estar offline ni timers que conviertan error a success. Mostrar progreso indeterminado si el servicio no publica bytes.

### Retirada de mocks

Quitar `src/data/people,opins,rooms,inbox,profile,admin`, useChatStore/useOpinStore/useRelations/useInboxStore/useSafetyStore, Session/Social/Prototype providers y simulateRequest de caminos productivos. Eliminar autorrespuestas, presencia/likesYou/notificaciones/counters fixtures, password/email/query de error demo, fake upload/compression, PWA timer, fake push/session/reverification, `CA-random`, eliminación programada en memoria y botones Simular. Constants visuales, tokens, imagen hero decorativa y preferencias cookie/dismiss se pueden portar después de revisión explícita. No añadir nueva dependencia Firebase.

### Límite de autorización y contratos ausentes

No tocar esquema, RLS/RPC/migraciones, auth/provider/guards, selección backend, realtime registry, servicios confiables, pagos, migración Firebase, funciones servidor ni CH-01. Las rutas protegidas se enumeran en la sección 12 (archivos protegidos); esa lista prevalece ante cualquier sugerencia de regeneración de código. No cambiar dependencias/configuración ni ejecutar deploy/commit en esta fase.

El brief no permite que Lovable invente UX funcional para límites, reglas de cuenta, taxonomías, consentimiento, roles o privacidad. Si no hay contrato, el control queda deshabilitado/ausente con estado honesto hasta entrega de ingeniería y ratificación de producto; no resolverlo conectando Firebase nuevo ni localStorage.

## 14. Pruebas de aceptación de una futura implementación

Estos tests son requisitos de aceptación, **no pruebas ejecutadas por esta auditoría**. Conservar tests existentes de protected-route, perfil/privilegios, send/receive/realtime, privado/receipts, notification registry, media y migration/schema; no debilitar mocks para ocultar regresiones.

| ID | Área | Escenario | Criterio |
| --- | --- | --- | --- |
| T01 | Auth/rutas | Usuario sin sesión, guest, sesión hidratando, cuenta válida, moderator/admin; deep links tras login; refresh; alias legacy | Ninguna fuga, loops ni acceso por role de prop; sigue pendiente política pública B04 |
| T02 | Registro/recovery | Registro válido, email duplicado/no confirmado, menor, profileRole faltante, política/version, token válido/expirado/usado, callback permitido | No éxito con false/{error}; no password demo; no sesión ficticia ni claims revocación ajena |
| T03 | Ahora | Fuentes con éxito/vacío/error parcial; inbox, personas visibles, esencias expiradas, OPIN actual e histórico | Contadores reales y navegación a entidad autorizada; fallo no desaparece como empty |
| T04 | OPIN | Crear/editar/cerrar/pausar/reanudar/borrar propio; intentar ajeno; like/reacción; comentarios; Mis OPIN; filtros; legacy posts largos | RawStatus preservado; límites y seguridad actuales; no pérdida corpus; no duplicación Firebase/Supabase |
| T05 | Chat público | A envía/B recibe; eco propio; retry tras respuesta perdida; replies; reacciones; imagen; paginar; cambio sala; reconnect; antispam/edad/guest | Un INSERT por clientId; una burbuja; RLS actor; catálogo permitido; cleanup sin listeners duplicados |
| T06 | Privados | Solicitud pendiente/aceptada/rechazada; intentar crear/envíar por RPC antes de aceptar; membresía ajena; bloqueo; historial; typing; receipts; retry | Servidor impide violar consentimiento aprobado; read/delivered sólo receipts; una ventana/hilo, cero permisos cliente |
| T07 | Solicitudes | Recibidas y enviadas, abrir aceptada; aceptar/rechazar dos veces; carrera accept/cancel/block; expiración/cooldown; usuario borrado | Transiciones persistentes y errores reales; sin expiración local inventada; capability no habilitada si backend ausente |
| T08 | Personas/relaciones | Sólo perfiles visibles, bloqueos ambos sentidos, intereses y favorito independientes, follow/post/save separado; match por servidor | Sin people fixtures, online falso, contadores fijos ni inferencia likesYou; paginación/búsqueda del contrato real |
| T09 | Perfil | Edición propia válida/inválida; updateProfile=false; edad opcional; comuna oculta; avatar; fotos adicionales/comment unsupported; OPIN perfil igual al feed | Sin borrar campos históricos ni toast falso; email/phone nunca proyección pública; sin role/premium/verified desde patch |
| T10 | Notificaciones | Campana+página+chat montados juntos; insertar remoto; mark/delete; partial bulk; entidad borrada/bloqueada; logout/login otro usuario | Un canal físico notifications:{uid}, IDs dedup; no fuga entre usuarios; destino validado, is_read persistente |
| T11 | Media | Formatos permitidos, HEIC/PDF corruptos, >10MiB, compresión real, salida >140KiB, avatar80KiB, error storage, firma expirada, cancel/retry | No blob URL persistida, paths correctos, RLS media, bytes reales y refresh firmado; no progreso fabricado |
| T12 | Privacy/security/cuenta | Cada toggle soportado verificado con segunda sesión; denegación de RLS; baja/reautenticación/job/cancelación si implementados | No promesas sin enforcement; sesiones/selfie/baja no habilitadas antes de backend; no UI demo de simulación |
| T13 | Admin | Usuario común y moderator según matriz; admin verdadero; reporte/sanción/ticket/broadcast; error parcial/rollback | RPC/RLS manda; sin setReports para sanción; no acceso por prop ni lógica backend nueva en frontend |
| T14 | Visual/responsive/accesibilidad | 360/390/768/1024/1440px; portrait/landscape, teclado móvil, zoom200%, light/dark, reduced motion, teclado/foco/SR | Sin overflow horizontal, composer visible, safe areas, bottomnav no tapa CTA; modales con focus trap; contraste y etiquetas |
| T15 | PWA/cookies/errores | Sin beforeinstallprompt, rechazado/aceptado/appinstalled, standalone/iOS; cookies reject opcionales; offline/reconnect | Sin éxito instalación por timer; sin trackers antes de consentimiento si política lo exige; no estado red por props |

La fase funcional completa sólo se considera lista cuando B01–B04 y cualquier gap que afecte una interacción habilitada están cerrados, los puertos faltantes se han entregado y la aceptación pasa contra el backend destino. Producir captura visual light/dark/móvil por pantalla y evidencia de red/persistencia/seguridad por vertical. La autoría frontend no sustituye la certificación de backend CH-01.

## 15. Cobertura, límites y criterio de salida

| Condición PASS solicitada | Estado de esta auditoría |
| --- | --- |
| Pantallas/rutas del ZIP | Inventariadas y mapeadas, incluidos admin/legal/system/recovery/settings extras; rutas target no todas registradas en real |
| Interacciones significativas | Inventario amplio trazado; ausencias/mutaciones sin API explícitas. No prueba de ejecución completa; controles semánticos adicionales podrían requerir revisión visual |
| Mocks | Familias y referencias por archivo identificadas; escaneo completo de señales adjunto. No afirmar prueba universal por ausencia de una palabra |
| Capacidades reales | Identificadas con fuente y servicios; también se detectaron placeholders dentro del propio real. No se declara catálogo de todos los features históricos del producto |
| Backend | Clasificado por flujo; target local distinguido de legacy y preestado remoto; no nueva certificación de producción |
| Scope Lovable / do-not-touch | Entregados con plan de archivos y aceptación |
| Cero interacciones críticas sin resolver | NO: B01/B02/B03/B04 abiertos; además B05–B12 según pantalla |
| Permiso para implementar en esta fase | NO: la solicitud fue sólo auditoría. No se modificó código |

El gate original sólo permite PASS y READY cuando todas las pantallas e interacciones significativas estén mapeadas, mocks y capacidades reales identificados, backend clasificado, scope/do-not-touch definidos y **cero mappings críticos pendientes**. El paquete documental se completó, pero B01–B04 y otros gaps aplicables siguen abiertos en el snapshot. Por ello el veredicto conservado es PARTIAL. Un ensayo local satisfactorio no cierra por sí mismo esos bloqueos.

Para una tarea posterior se debe definir primero el alcance (actualizar evidencia, cerrar un contrato, diseñar presentación o implementar una vertical). Este documento no sustituye la lectura de los archivos actuales ni demuestra que una migración esté aplicada. La base de código y CH-01 pueden haber avanzado desde el snapshot.

## 16. Procedencia y comprobación de la consolidación

Este archivo reúne la información de los ocho informes siguientes. No es necesario adjuntarlos además para comprender los mapas y el encargo incluidos aquí. Las tablas duplicadas del maestro y del brief se sustituyeron por sus versiones únicas; el plan de archivos remite a la tabla de rutas dentro de este mismo documento. Los dos campos de éxito/error idénticos en las 174 filas se expresaron una sola vez en la sección 10.

Se conservaron 26 destinos de ruta, 30 grupos de componentes, 174 IDs de interacción, 23 contratos de entidades, 19 adapters, 12 bloqueos y 15 escenarios de aceptación. Las rutas fuente son referencias al código, no adjuntos embebidos. Los inventarios masivos de archivos, señales y hashes auxiliares siguen en el paquete de auditoría original; no hacen falta para interpretar este documento, pero no se reproducen como si fueran código fuente.

| Informe original | Bytes | SHA256 |
| --- | --- | --- |
| CHATACTIVO_MAGIC_INTEGRATION_MASTER_REPORT.md | 79707 | 84320ec9b09a7bbb3eff9c73bf44b851b3367d991b6f07cbea0062bb8394fbff |
| CHATACTIVO_MAGIC_TO_REAL_ROUTE_MAP.md | 13392 | 76f07ff56decec2cbb321581ca6912f79171c29a3b2b8a054529d22d5fedcf18 |
| CHATACTIVO_MAGIC_TO_REAL_COMPONENT_MAP.md | 10481 | a9e78b87520e85d7ab3b4345bcdf677325ee63e871c1a7bf4fe997b3756deabe |
| CHATACTIVO_MAGIC_TO_REAL_DATA_CONTRACT_MAP.md | 21519 | bea9d16624211d7fbc64a32f09eb2c43168147bf4956fa59b1ac8c0156e544a5 |
| CHATACTIVO_MAGIC_TO_REAL_INTERACTION_MAP.md | 73768 | 8974a7fc4f22b1f619e9de38fda94d89df23725c913da8992ad0be348ca8a3f2 |
| CHATACTIVO_MAGIC_MOCK_AND_DUPLICATION_AUDIT.md | 12954 | 426c5422ed3fdff8f2993abe7464a7345855b9343bb48c324942f992c66d1413 |
| CHATACTIVO_LOVABLE_DO_NOT_TOUCH.md | 5961 | 9d6baa19617ac8346b397b9e0cd2701b3d557fc27b30355325efe581b5e401d3 |
| CHATACTIVO_LOVABLE_IMPLEMENTATION_BRIEF.md | 40620 | 416bee6cf53f50e8b3d6204f220ab69dedff52a43237bfd6975e6e9ea4a9edeb |

Consolidación generada: `2026-10-20T00:43:53.342912+00:00`. Documento de contexto; no nueva validación del backend ni del producto.
<!-- END_ARCHIVED_SOURCE_01 -->


---

<a id="fuente-02"></a>

# Anexo 02 — Maestro de producto CHAT2-01/02/03

> **Límite de esta copia:** PROPUESTAS Y VERDAD HISTÓRICA: incluye anexos B–H, funciones latentes y decisiones recomendadas; no convertir recomendaciones en aprobaciones.
> SHA256 origen: `36ea678537beb9143c77dfd6e70966db4cbc9e436741789df801e6753005f1df`.

<!-- BEGIN_ARCHIVED_SOURCE_02 -->
# CHATACTIVO CHAT2-01 — Master Product Flow Audit

Estado: `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`  
Fecha de auditoría: 2026-10-19 (America/Santiago)  
Propósito: reconstruir el producto visible actual antes del prototipo de Magic Patterns.

## 1. Alcance, evidencia e integridad

La auditoría fue estática y de solo lectura. Se revisaron `src/App.jsx`, páginas, componentes, contextos, hooks, servicios, configuración, migraciones, reglas, assets, documentación y pruebas. No se ejecutaron cuentas, mensajes, reportes, uploads ni escrituras remotas. No se modificó código de producto, backend, esquema, migraciones, RLS, RPC, CH-01, ni se hizo commit, push o deploy.

La línea base observada fue:

| Evidencia | Valor |
|---|---|
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| Estado inicial | árbol ya modificado por trabajo CH-01; no se hizo reset/clean/checkout |
| Rutas declaradas en `src/App.jsx` | 113 entradas, incluyendo aliases, trailing slash, legacy y dev-only |
| Archivos JSX bajo `src/pages`/`src/components` | 195 |
| Servicios exportados | 50 archivos; capacidades de auth, chat, social, OPIN, media, presencia, notificaciones y moderación |
| Pruebas de contrato ejecutadas | 7 archivos, 70 tests, `70 passed` |
| Cambios de producto durante esta auditoría | 0 |

El árbol compartido estaba en `MOVING_BASELINE`: había 143 archivos modificados/no rastreados antes de comenzar, muchos pertenecientes a CH-01. Las conclusiones describen el contenido leído en esa línea de trabajo y deben revalidarse si CH-01 sigue escribiendo los mismos archivos.

Este mismo archivo incorpora el cierre de completitud solicitado en la segunda pasada. Las etiquetas históricas de las secciones 2–10 se conservan para trazabilidad; cuando el Anexo F aporta evidencia más reciente, su `CURRENT_PRODUCT_TRUTH` prevalece sobre la etiqueta histórica. No se generó otro informe Markdown.

## 2. Clasificación y resumen ejecutivo

| Clasificación | Hallazgos de capacidad |
|---|---:|
| `YA_EXISTE` | 58 |
| `EXISTE_PERO_VISUALMENTE_CAMBIA` | 21 |
| `EXISTE_PARCIAL` | 27 |
| `NO_EXISTE` | 16 |
| `NO_APORTA` | 8 |
| `INCIERTO` | 19 |
| Total de afirmaciones clasificadas | 149 |

Las cifras son filas de capacidad auditadas, no cantidad de componentes. Una fila exige evidencia de archivo/componente, trigger, resultado y dependencia. Los detalles están consolidados en los anexos B–E de este mismo documento.

### Hallazgos críticos

1. **Eliminación de cuenta:** no existe pantalla, confirmación, reautenticación ni operación visible. `supabaseAuthService.resetPassword` sí existe, pero tampoco tiene ruta `/reset-password` ni UI.
2. **Bloqueo incompleto:** `blockService.blockUser` se invoca desde `UserActionsModal` con `window.confirm`, pero no hay UI de lista/desbloqueo. No se pudo probar en el front el efecto sobre OPIN, comentarios, discovery, notificaciones, presencia y conversaciones existentes.
3. **Reportes parciales:** `ReportModal` cubre usuario/mensaje desde chat con seis motivos; `AvatarMenu.handleReport` es un TODO que solo muestra “próximamente”. No hay evidencia de flujo completo para OPIN, comentario, media o mensaje privado.
4. **Invitación privada:** hay estados de solicitud enviada/recibida, aceptar/rechazar y toasts, pero la expiración, cancelación, duplicados, bloqueo mientras está pendiente y el efecto de rechazo no tienen una superficie completa verificable.
5. **Media privada:** `supabaseMediaService` soporta upload, pero la UI V2 debe confirmarse por estado de fallo/reintento/visor en cada superficie; no hay una única especificación consistente para avatar, OPIN, público y privado.
6. **Navegación móvil:** `ChatBottomNav` existe y contiene privados sugeridos/recientes, OPIN y Baúl condicional; la equivalencia completa con desktop y el comportamiento en todas las rutas no está formalizada.
7. **Moderación:** existen paneles admin, sanciones, tickets y alertas, pero el usuario reportante no tiene estado de seguimiento claro y las consecuencias visibles de moderación no son uniformes.
8. **Selective reveal:** no se encontró blur/reveal revocable de fotos equivalente a la hipótesis de producto; debe tratarse como futuro `NO_EXISTE`, no como funcionalidad actual.

## 3. Inventario de rutas

### Superficies principales

| Ruta | Pantalla/componente | Acceso | Resultado actual |
|---|---|---|---|
| `/` | `SEOLandingHome` | público | landing SEO; CTA lleva a chat/auth |
| `/auth` | `AuthPage` | público | login/registro, edad >=18, rol y aceptación de normas |
| `/home`, `/inicio`, `/lobby` | `LobbyPage` | protegido; guests según `authGuard` | lobby con entradas a chat, OPIN, Baúl, eventos y modales |
| `/chat/:roomId` | `ChatPage` | público/guest autenticado según sala | mensajes, presencia, reacciones, reportes, privados y media |
| `/opin` | `OpinFeedPage` | público | feed de OPIN, estados, reacciones, comentarios y CTA privado |
| `/opin/new` | `OpinComposerPage` | protegido | crear intención OPIN; sustituir/eliminar intención activa |
| `/baul` | `BaulPage` | layout principal | tarjeta diaria, likes/matches/actividad; varias piezas pausadas o condicionadas |
| `/profile` | `ProfilePage` | protegido | edición, avatar/foto, favoritos, comentarios, verificación, ticket |
| `/profile/:userId` | `ProfileViewPage` + `PublicProfileView` | público | perfil de otro usuario y botón de mensaje; acciones sociales vienen de modales |
| `/premium` | `PremiumAccessRoute` | registrado o notice público | página informativa; checkout no operativo |
| `/normas-comunidad` | `CommunityPolicyPage` | público | normas, seguridad, sanciones y privacidad |
| `/faq`, `/preguntas-frecuentes` | `FAQPage` | público | preguntas frecuentes |
| `/anonymous-chat` | `AnonymousChatPage` | público | superficie anónima separada |
| `/thread/:threadId` | `ThreadDetailPage` | público | legacy/foro no indexable |
| `/admin`, `/admin/tickets`, `/admin/tickets/:ticketId` | `AdminPage`, `AdminTicketsPage`, `TicketDetailPage` | protegido; rol efectivo se verifica dentro | reportes, analytics, sanciones, tickets, notificaciones y herramientas admin |

### Aliases, legacy y rutas internas

Las rutas `/gay`, `/landing`, `/chat-gay-chile`, regionales (`/ar`, `/br`, `/mx`, `/es`, ciudades), `/hetero/*`, `/mas-30`, `/santiago` y `/global` son landings/SEO. `/chat`, `/chat/global`, `/chat/conversas-libres`, `/chat/amistad`, `/chat/quedar-ya`, `/chat/gaming` y `/chat-secondary/:roomId` muestran aviso legacy o redirigen a `/chat/principal`. `/anonymous-forum`, `/foro-gay`, `/gaming` y `/video-chat-gay` redirigen a la sala principal. `/test`, `/test-modal` y `/es-test` solo se registran en desarrollo. El wildcard `*` redirige a `/chat/principal`; por tanto no hay pantalla 404 independiente.

### Apéndice A — las 113 entradas declaradas

La siguiente lista se extrajo literalmente de las etiquetas `<Route path>` de `src/App.jsx`. Las barras finales son aliases independientes para el router, aunque comparten pantalla.

`/test`, `/test-modal`, `/`, `/gay`, `/gay/`, `/landing`, `/landing/`, `/chat-gay-chile`, `/chat-gay-chile/`, `/chat-gay-santiago-centro`, `/chat-gay-santiago-centro/`, `/hetero`, `/hetero/`, `/hetero/chat`, `/hetero/chat/`, `/hetero/amistad`, `/hetero/amistad/`, `/argentina`, `/ar`, `/modal-arg`, `/modal-arg/`, `/brasil`, `/br`, `/modal-br`, `/modal-br/`, `/mexico`, `/mx`, `/mx/cdmx`, `/modal-mx`, `/modal-mx/`, `/españa`, `/es`, `/es/madrid`, `/modal-es`, `/modal-es/`, `/es-test`, `/es/`, `/mx/`, `/ar/`, `/br/`, `/mx/cdmx/`, `/ar/buenos-aires`, `/ar/buenos-aires/`, `/es/madrid/`, `/br/sao-paulo`, `/br/sao-paulo/`, `/argentina/`, `/brasil/`, `/mexico/`, `/españa/`, `/argentina/buenos-aires`, `/argentina/buenos-aires/`, `/brasil/sao-paulo`, `/brasil/sao-paulo/`, `/home`, `/inicio`, `/lobby`, `/auth`, `/normas-comunidad`, `/faq`, `/preguntas-frecuentes`, `/global`, `/gaming`, `/video-chat-gay`, `/video-chat-gay/`, `/mas-30`, `/santiago`, `/chat/conversas-libres`, `/chat/conversas-libres/`, `/chat`, `/chat/`, `/chat/global`, `/chat/global/`, `/chat/hablar-primero`, `/chat/hablar-primero/`, `/chat/mas-30`, `/chat/mas-30/`, `/chat/santiago`, `/chat/santiago/`, `/chat/es-main`, `/chat/es-main/`, `/chat/br-main`, `/chat/br-main/`, `/chat/mx-main`, `/chat/mx-main/`, `/chat/ar-main`, `/chat/ar-main/`, `/chat/amistad`, `/chat/amistad/`, `/chat/quedar-ya`, `/chat/quedar-ya/`, `/chat/gaming`, `/chat/gaming/`, `/chat/:roomId`, `/chat-secondary/:roomId`, `/anonymous-chat`, `/anonymous-forum`, `/anonymous-forum/`, `/foro-gay`, `/foro-gay/`, `/thread/:threadId`, `/baul`, `/opin`, `/opin/new`, `/profile/:userId`, `/profile`, `/premium`, `/premium/`, `/admin`, `/admin/tickets`, `/admin/tickets/:ticketId`, `/admin/cleanup`, `*`.

### Guardas y navegación

`PrivateRoute` usa `resolveProtectedRoute` y muestra “Verificando sesión…” mientras hidrata; sin autorización envía a `/auth`. `HomeRoute` envía al chat principal si no hay usuario. `LandingRoute` redirige a `/home` o `/chat/principal` para usuarios registrados. El refresh conserva la sesión mediante `AuthContext`; la sesión expirada cae en `/auth` cuando el guard recibe usuario nulo. No hay deep-link público documentado para abrir una conversación privada ni una notificación con destino validado en todas las variantes.

## 4. Navegación y controles globales

`Header` ofrece Chat (`/chat/principal`), OPIN (`/opin`) y Baúl cuando `ENABLE_BAUL`; en desktop agrega avatar menu, campana de notificaciones y enlaces de ayuda. `ChatBottomNav` adapta Chat, OPIN, Baúl y una bandeja de privados en móvil. `AvatarMenu` ofrece inicio, perfil, editar perfil, cambiar foto, ajustes de notificaciones, admin y cerrar sesión. Para invitados ofrece cambiar nombre, crear perfil/iniciar sesión y un “Hacer denuncia” que actualmente es un TODO.

`Footer` enlaza FAQ, términos, privacidad, aviso legal y “Centro de Seguridad”; este último emite `openDenunciaModal`, pero la existencia de un listener global debe verificarse antes de prototipar como flujo funcional. `OfflineNotice` muestra offline/reconectando; `ErrorBoundary` permite recargar o volver a inicio.

## 5. Matriz de capacidades por dominio

| Dominio | Evidencia actual (archivo → trigger → resultado) | Clasificación |
|---|---|---|
| Entrada/SEO | `App.jsx` → cargar ruta → landing regional/redirect/chat | `YA_EXISTE` |
| Login | `AuthPage` → submit email/password → `AuthContext.login`, toast y destino redirect | `YA_EXISTE` |
| Registro | `AuthPage` → edad, rol, checkbox normas → `AuthContext.register`, perfil y destino | `YA_EXISTE` |
| Invitado | `GuestUsernameModal`/`signInAsGuest` → alias/edad/normas → sesión anónima y límites | `YA_EXISTE` |
| Verificación de email | servicios Firebase/Supabase disponibles, no hay pantalla de verificación visible | `INCIERTO` |
| Recuperar contraseña | `supabaseAuthService.resetPassword` → email `/reset-password`; no existe ruta/UI | `EXISTE_PARCIAL` |
| Logout | `AvatarMenu`/`ProfilePage` → `logout` → `/landing` o estado guest | `YA_EXISTE` |
| Eliminar cuenta | búsqueda de UI/servicios no encontró operación de cuenta | `NO_EXISTE` |
| Perfil propio | `ProfilePage`/`EditProfileModal` → guardar → actualización de perfil | `YA_EXISTE` |
| Avatar/foto | `AvatarSelector`, `PhotoUploadModal`, `photoUploadService` → picker/compress/upload | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Perfil público | `ProfileViewPage` → `/profile/:userId` → `getPublicProfileExtended` | `YA_EXISTE` |
| Like | OPIN `toggleLike`; Baúl `darLike` → persistencia y contadores | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Favorito | `UserActionsModal` → add/remove → lista propia, límite 15, toast | `YA_EXISTE` |
| Bloquear | `UserActionsModal` → confirm → `blockUser` → toast | `EXISTE_PARCIAL` |
| Desbloquear | `blockService.unblockUser` existe; no entry point visible | `EXISTE_PARCIAL` |
| Reportar usuario/mensaje | `ReportModal` → motivo → `createReport` → toast | `EXISTE_PARCIAL` |
| OPIN crear | `OpinComposerPage` → texto/intención → `createOpinPost` | `YA_EXISTE` |
| OPIN editar/eliminar | `OpinCard`/composer → service → soft delete/status | `YA_EXISTE` |
| OPIN reacciones | `OpinCard` → emoji → `toggleReaction` | `YA_EXISTE` |
| OPIN comentarios | `OpinCommentsModal` → add/delete/reply preview | `YA_EXISTE` |
| OPIN report/block | no trigger equivalente completo en card/comment | `INCIERTO` |
| Chat público | `ChatPage`/`ChatMessages`/`ChatInput` → send/subscribe/reaction/delete | `YA_EXISTE` |
| Chat público media | `ChatInput` → picker/upload → preview/send; fallos dependen de servicio | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Presencia | `presenceService` → join/heartbeat/typing → columnas y dots | `YA_EXISTE` |
| Invitar a privado | `socialService`, `PrivateChatRequestModal`, invite toast → request/accept/reject | `EXISTE_PARCIAL` |
| Chat privado | `PrivateChatContext`/`PrivateChatWindowV2` → inbox, send, reply, receipts, typing | `YA_EXISTE` |
| Chat privado media | `supabaseMediaService.uploadPrivateChatPhotoToSupabase` + V2 UI | `EXISTE_PARCIAL` |
| Notificaciones | `NotificationBell`, panels, `socialService`/system service → badge, read, delete | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Discovery/personas | lobby, presencia, sugerencias privadas y comunas; no search único | `EXISTE_PARCIAL` |
| Baúl | `BaulPage`, tarjeta/matches/actividad/metricas | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| Reglas/legal | footer, `CommunityPolicyPage`, notice en registro | `YA_EXISTE` |
| Ajustes | `AvatarMenu` push interests; `AjustesModal` contiene CTA Próximamente | `EXISTE_PARCIAL` |
| Premium | `/premium`, límites y CTA Premium | `EXISTE_PARCIAL` |
| Moderación admin | `AdminPage`, `moderationService`, `sanctionsService`, tickets | `YA_EXISTE` |
| PWA/offline | splash PWA, install banner, OfflineNotice | `EXISTE_PERO_VISUALMENTE_CAMBIA` |

## 6. Estados globales que deben entrar al prototipo

| Área | Estados evidenciados |
|---|---|
| Auth | hidrata, loading, credenciales inválidas, usuario inexistente, bloqueado, demasiados intentos, red caída, registro edad/rol/normas inválidos |
| Chat público | loading, sala vacía, error de carga, offline, reconnecting, unread/new marker, typing, upload/send failure, mensaje borrado, moderado, bloqueado |
| Chat privado | inbox vacío, request pending/received, unread, typing, older messages, read/delivered, failure/retry, contact-share locked/revocable, partner blocked/deleted |
| OPIN | loading skeleton, feed vacío contextual, error, post pausado/cerrado/deleted, comments loading/error, invite error |
| Perfil | profile loading/not found, oculto, guest restrictions, missing avatar, favorites loading/empty, verification progress |
| Media | picker cancel, invalid MIME/size, compress, progress, preview, failure, delete, signed URL refresh |
| Seguridad | report validation/error/success, block confirmation/success/failure, sanction/ban, removed-content placeholder |
| Navegación | session pending, protected redirect, legacy notice, fallback wildcard, offline notice, ErrorBoundary |

## 7. Dependencias de backend y orfandad

### Inventario de servicios orientado a capacidades visibles

| Servicio | Métodos relevantes | Superficie UI | Resultado auditado |
|---|---|---|---|
| `supabaseAuthService.js` / `AuthContext.jsx` | `signUpWithEmail`, `signInWithEmail`, `signInAnonymously`, `signOut`, `resetPassword`, `updatePassword` | `/auth`, guest modal | signup/login/logout visibles; recovery/update password sin pantalla |
| `userService.js` / `supabaseProfileService.js` | `createUserProfile`, `getUserProfile`, `getPublicProfileExtended`, `updateUserProfile`, `updateSupabaseProfile`, `updateSupabasePreferences` | `ProfilePage`, `EditProfileModal`, `ProfileViewPage` | perfil propio/público visible |
| `blockService.js` | `blockUser`, `unblockUser`, `isBlocked`, `isBlockedBetween`, `subscribeToBlockedUsers` | `UserActionsModal`, `ChatPage` | block visible; unblock/list no |
| `reportService.js` | `createReport`, `getUserReports`, `getAllReports`, `updateReportStatus` | `ReportModal`, `AdminPage` | user/message + admin status; OPIN/private/media incompleto |
| `chatService.js` / `supabaseChatService.js` | `sendMessage`, `subscribeToRoomMessages`, `addReactionToMessage`, `deleteMessageWithMedia`, `markMessagesAsRead`, `updateMessage` | `ChatPage`, `ChatMessages`, `ChatInput` | público realtime y delete/reaction |
| `presenceService.js` / `supabasePresenceService.js` | `joinRoom`, `leaveRoom`, `subscribeToRoomUsers`, `updateTypingStatus`, `setAvailabilityForConversation` | room sidebars, typing, private window | presencia/typing visible; privacy/multi-tab no probado |
| `socialService.js` / `supabasePrivateChatService.js` | `sendPrivateChatRequest`, `respondToPrivateChatRequest`, `getOrCreatePrivateChat`, `sendMessageToPrivateChat`, `sendRichPrivateChatMessage`, `subscribeToPrivateInbox`, `addToFavorites`, `getFavorites` | action modal, request toast/modal, private V2, profile | mayoría visible; edge states parciales |
| `supabaseMediaService.js` / `photoUploadService.js` | `uploadProfilePhotoToSupabase`, `uploadPrivateChatPhotoToSupabase`, `uploadPublicChatPhotoToSupabase`, `uploadOpinPhotoToSupabase`, `deleteSupabaseMedia` | photo modal, chat input, OPIN composer | upload surfaces; policy/error parity incompleta |
| `opinService.js` / `supabaseOpinService.js` | `createOpinPost`, `getOpinFeed`, `editOpinPost`, `deleteOpinPost`, `toggleLike`, `toggleReaction`, `addComment`, `deleteComment`, `updateOpinStatus` | OPIN feed/card/composer/comments | visible y persistente |
| `systemNotificationsService.js` / `userNotificationDispatchService.js` | `createSystemNotification`, `subscribeToSystemNotifications`, `markNotificationAsRead`, `deleteNotifications`, `dispatchUserNotification` | bell/panels/admin broadcast | visible; destinos y duplicados parciales |
| `pushNotificationService.js` | `requestNotificationPermission`, `savePushInterestPreferences`, `updateAppBadge` | avatar notification settings | visible para registrado; permission denied visible |
| `sanctionsService.js` / `moderationService.js` | `createSanction`, `checkUserSanctions`, `moderateMessage`, `resolveModerationAlert` | login gate, ChatPage, AdminPage | admin/backend y algunos mensajes |
| `ticketService.js` | `createTicket`, `getUserTickets`, `subscribeToTicket`, `sendTicketMessage`, `updateTicketStatus` | profile ticket, admin tickets | visible |
| `tarjetaService.js` / `supabaseBaulService.js` | `crearTarjetaAutomatica`, `darLike`, `verificarMatch`, `obtenerMisMatches`, `enviarMensajeTarjeta`, `dejarHuella` | Baúl/card/matches/activity | visible, feature/legacy parity pendiente |
| `eventosService.js` | `obtenerEventosVisibles`, `unirseAEvento`, `registrarParticipacionEvento`, `desactivarEvento` | lobby/event banners/calendar | visible parcial |
| `geolocationService.js` | `requestAndSaveLocation`, `getUserLocation`, `disableUserLocation` | comuna/location prompts | backend/service; UI completa incierta |
| `rewardsService.js` | `subscribeToUserRewards`, `applyRewardToUser`, `revokeReward` | reward modal/profile badges | visible en listener, consecuencias de entitlement parciales |

### Capacidades backend sin una superficie de usuario completa

`resetPassword`, `unblockUser`, `getUserReports`, `getFavoriteAudienceCount`, `getPrivateChatSharedContacts`, `respondToPrivateChatContactShare`, `deleteSupabaseMedia`, `markIncomingMessagesStatus`, `getOpinPostsForAdmin`, `updateUserPreferences`, varios métodos de ticket y las consultas de sanción tienen servicio, pero no un journey de usuario final completo o verificable. Deben clasificarse como `BACKEND_WITHOUT_UI` o como superficie admin antes del handoff.

### Controles de UI sin backend/resultado completo

`AvatarMenu.handleReport` solo muestra “Sistema de denuncias próximamente disponible”; `AjustesModal` presenta funcionalidad futura; botones de premium conducen a una página informativa sin compra; varias acciones de perfil dependen de `UserActionsModal` y no están presentes directamente en `PublicProfileView`; no hay delete-account action. Son `UI_WITHOUT_BACKEND` o `PARTIAL_FLOW`.

## 8. Consecuencias cross-feature (resumen)

| Acción | Perfil | Discovery | OPIN/comentarios | Público | Privado | Favoritos | Notificaciones | Presencia |
|---|---|---|---|---|---|---|---|---|
| Bloquear | botón y toast; perfil destino no especificado | exclusión no probada | filtro no probado | filtro por `isBlockedBetween` en ChatPage | error `BLOCKED`; cierre/conversación existente no especificado | no se elimina explícitamente | no se purgan explícitamente | no se documenta |
| Desbloquear | sin entry point | no verificado | no verificado | no verificado | no verificado | no verificado | no verificado | no verificado |
| Favorito | lista propia, máximo 15 | integración parcial | ninguna consecuencia probada | ninguna | ninguna | persistencia y remove | no hay notificación social confirmada | muestra online en lista |
| Reportar | ReportModal desde chat; perfil no uniforme | no | no | mensaje reportable | participante/mensaje no uniforme | no | admin puede actualizar estado | sanciones admin |
| Eliminar cuenta | no implementado | desconocido | desconocido | desconocido | desconocido | desconocido | desconocido | desconocido |
| Eliminar OPIN | soft delete propio | desaparece del feed de servicio | comentarios dejan de ser accesibles según query | n/a | invitaciones derivadas no documentadas | n/a | destino de notificación no documentado | n/a |
| Aceptar invitación | abre privado | candidato queda en privado | OPIN puede ser fuente | n/a | conversación creada/activa | n/a | notification read | presencia privada |

## 9. Completeness proof

| Requisito | Resultado |
|---|---|
| A. 100% rutas clasificadas | **Parcial:** las 113 entradas están enumeradas en el apéndice y agrupadas por pantalla; las rutas lazy legacy requieren validación visual adicional. |
| B. Navegación completa | **Parcial:** Header, bottom nav, avatar y footer mapeados; listeners globales y equivalencia móvil/desktop pendientes. |
| C. Controles primarios | **Parcial:** controles de auth/chat/OPIN/profile/admin mapeados; secundarios de componentes legacy y admin requieren inventario lineal adicional. |
| D. Servicios | **Parcial:** exports listados y orfandades señaladas; falta prueba runtime de cada provider Firebase/Supabase. |
| E. Tests | **Cumplido para suite existente:** 7 archivos, 70/70; no prueba journeys completos ni UI de cuenta borrada. |
| F. Text search | **Cumplido:** búsquedas de bloquear/desbloquear/reportar/eliminar/favoritos/privado/invitar/foto/perfil/normas/mensaje/reacción/notificación. |
| G. Orphan detection | **Parcial:** backend sin UI y UI sin backend principales identificados; faltan componentes admin/legacy de baja prioridad. |
| Blueprint Magic Patterns | **Cumplido en documentos asociados**, condicionado a cerrar críticos. |

## 10. Decisión de handoff

**Registro histórico de la primera pasada:** `CHAT2_01_INCOMPLETE_AUDIT`. En esa fecha todavía faltaba separar ausencia de evidencia y decisión de producto. El cierre actualizado, con esos huecos clasificados y con su evidencia, está en el Anexo F como `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`.

---

# Anexo B — Catálogo unificado de pantallas

Cada pantalla conserva entry/exit, acciones, estados y clasificación. `S42–S44` son huecos actuales que deben aparecer en el prototipo futuro.

| ID | Ruta/modal | Entry points y propósito | Acciones / exits | Estados exigidos | Clasificación |
|---|---|---|---|---|---|
| S01 | `/` SEO home | entrada pública y landings regionales | CTA → chat/auth | first/returning/redirect | `YA_EXISTE` |
| S02 | `/auth` login | Header, CTA, protected redirect | login, registro, volver | credenciales, red, banned | `YA_EXISTE` |
| S03 | `/auth` registro | tab/quick signup | edad, rol, email, password, normas → home | validación, duplicado, weak password | `YA_EXISTE` |
| S04 | guest identity modal | landing/chat | nombre, edad, normas → chat | loading/error/duplicate | `YA_EXISTE` |
| S05 | `/home` lobby | sesión/login | sala, OPIN, Baúl, eventos, signup | loading/no rooms/guest gate | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S06 | `/chat/:roomId` shell | lobby, SEO, deep link | sidebar/header/bottom nav | loading/unauthorized/legacy | `YA_EXISTE` |
| S07 | public room messages | ChatPage | send, reply, react, delete, report, profile | loading/empty/offline/reconnect/send failure/moderated | `YA_EXISTE` |
| S08 | public chat input | room shell | text, emoji, quick phrase, comuna, photo | validation/limit/upload progress/failure | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S09 | room user/profile modal | avatar/message | profile, private, favorite, comment, block, report | guest/blocked/deleted | `EXISTE_PARCIAL` |
| S10 | report modal | message/user/security candidate | reason → create report | guest/missing reason/success/error | `EXISTE_PARCIAL` |
| S11 | private invite toast | realtime notification | accept/decline/close timeout | pending/duplicate/expiry | `EXISTE_PARCIAL` |
| S12 | private request modal | sender/receiver request | accept/reject/close | sender pending/receiver decision | `YA_EXISTE` |
| S13 | private inbox sheet | mobile nav/global window | search, suggested, recent, open/close/remove | empty/unread/loading | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S14 | private chat V2 | profile/inbox/invite | text/photo/reply/emoji/receipts/typing/contact share | loading/older/failure/retry/blocked/deleted | `EXISTE_PARCIAL` |
| S15 | `/opin` feed | Header/bottom nav | create/filter/comments/react/profile/private invite | skeleton/empty/error/paused/closed/deleted | `YA_EXISTE` |
| S16 | `/opin/new` composer | feed CTA/protected redirect | text/status/publish/replace/cancel | validation/limit/duplicate active | `YA_EXISTE` |
| S17 | OPIN card | feed | reaction/comments/delete own/Baúl/private | stable/paused/closed/media error | `YA_EXISTE` |
| S18 | OPIN comments modal | card | add/delete/quick reply/invite | loading/empty/blocked/error | `YA_EXISTE` |
| S19 | `/baul` | lobby/header | card, like, visit, huella, match, message | empty/day rotation/auth gate | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S20 | Baúl editor | own card | edit intent/profile/hours/photo | validation/save error | `EXISTE_PARCIAL` |
| S21 | Baúl matches/activity | card CTA | profile/message/read | empty/unread/loading | `EXISTE_PARCIAL` |
| S22 | `/profile` | avatar menu | edit/avatar/photo/favorites/comments/ticket/verify/logout | loading/missing/upload failure | `YA_EXISTE` |
| S23 | edit profile modal | own profile | save/cancel fields | unsaved/validation | `YA_EXISTE` |
| S24 | avatar/photo modals | profile/avatar | choose/upload/remove | cancel/MIME/size/progress/failure | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S25 | `/profile/:userId` | OPIN/chat/favorites/notifications | back/profile/send | loading/not found/hidden/blocked/deleted | `EXISTE_PARCIAL` |
| S26 | favorites modal | own profile | select → actions → public profile | loading/empty/removed | `YA_EXISTE` |
| S27 | notification panel | bell | destination/read/delete | empty/unread/stale destination | `EXISTE_PARCIAL` |
| S28 | notification interests | avatar menu | push permission/toggles | denied/guest restriction | `YA_EXISTE` |
| S29 | `/premium` | limits CTA/nav | information → chat/auth | no checkout/expired entitlement | `EXISTE_PARCIAL` |
| S30 | `/normas-comunidad` | footer/registration | read legal/safety | version/mobile | `YA_EXISTE` |
| S31 | `/faq` | footer | read/back | static loading/error | `YA_EXISTE` |
| S32 | footer security | footer | emits `openDenunciaModal` | listener absent/unknown | `INCIERTO` |
| S33 | offline notice | network loss | reconnect/retry implicit | offline/reconnecting/online | `YA_EXISTE` |
| S34 | PWA splash/install | standalone/banner | dismiss/install | first session/unsupported | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S35 | `/admin` dashboard | admin menu | analytics/reports/notifications/moderation/rooms | denied/empty/error | `YA_EXISTE` |
| S36 | admin report card | reports tab | status/open chat/sanction/resolve/reject | loading/no reports/concurrency | `YA_EXISTE` |
| S37 | admin sanctions | report/user | warning/mute/ban/restore | permission/confirm/failure | `YA_EXISTE` |
| S38 | `/admin/tickets` | profile/admin | list/search/status/assign | empty/unauthorized/realtime | `YA_EXISTE` |
| S39 | ticket detail | ticket list | message/status/priority/assign | send failure/closed | `YA_EXISTE` |
| S40 | legacy notice | archived chat routes | CTA principal | no independent content | `NO_APORTA` |
| S41 | wildcard fallback | unknown route | redirect principal | no 404 detail | `EXISTE_PERO_VISUALMENTE_CAMBIA` |
| S42 | account deletion | settings/profile expected | warning/reauth/final cleanup | all consequences | `NO_EXISTE` |
| S43 | password recovery | login expected | email/reset route | invalid/expiry | `EXISTE_PARCIAL` |
| S44 | blocked users list | settings expected | unblock | empty/blocked profile | `EXISTE_PARCIAL` |

Regla de prototipo: cada pantalla debe tener variantes `loading`, `empty`, `error`, `permission denied`, `not found`, `blocked`, `deleted`, `offline/reconnecting` cuando aplique.

# Anexo C — Catálogo unificado de journeys

| ID | Journey y secuencia | Resultado actual | Clasificación |
|---|---|---|---|
| J01 | visitante → landing → guest/auth → chat | edad/normas condicionan guest | `YA` |
| J02 | registro → edad/rol/email/password/normas → home | perfil básico y redirect | `YA` |
| J03 | login → sanciones → redirect/home | errores y banned toast | `YA` |
| J04 | avatar/profile → logout → landing | sesión limpia | `YA` |
| J05 | login → `resetPassword` | no link ni `/reset-password` | `NO` |
| J06 | perfil propio → edit → save | campos, avatar, fotos, intereses, comuna, visibilidad | `YA` |
| J07 | chat → avatar → perfil público | modal, `/profile/:id`, back | `YA` |
| J08 | OPIN → autor/comment → perfil | acción depende de card/modal | `PARCIAL` |
| J09 | user action → favorite toggle | persistencia, límite 15, toast | `YA` |
| J10 | user action → confirm → block | toast; cross-feature incompleto | `PARCIAL` |
| J11 | blocked list → unblock | service sin entry point | `NO` |
| J12 | chat user → report modal → reason → report | success/error; guest → auth | `PARCIAL` |
| J13 | OPIN/comment → report | trigger completo no demostrado | `INCIERTO` |
| J14 | private/media → report | UI uniforme no demostrada | `INCIERTO` |
| J15 | OPIN → composer → publish | active intent y replacement | `YA` |
| J16 | OPIN card → reaction/comments/profile/private | interacción visible | `YA` |
| J17 | OPIN own intent → pausado/cerrado/delete | lifecycle visible | `YA` |
| J18 | room → validate/moderate → send → realtime | optimistic/failure/retry/reconnect | `YA` |
| J19 | public media → compress/upload/preview/send | failure matrix incompleta | `PARCIAL` |
| J20 | public message → reply/react/delete/report/block | moderation parcial | `PARCIAL` |
| J21 | profile → private request/open | depende del servicio/estado | `PARCIAL` |
| J22 | invite received → accept/reject | toast/modal y pending sender | `YA` |
| J23 | invite duplicate/expire/cancel/block/report | state machine incompleta | `PARCIAL` |
| J24 | private inbox → text → receipts/typing | V2/context/service | `YA` |
| J25 | private photo → upload/viewer/send | failure/retry incierto | `PARCIAL` |
| J26 | private → report/block/contact share | report entry incompleta | `PARCIAL` |
| J27 | favorites → profile → remove | empty/max 15 | `YA` |
| J28 | notifications → destination/read/delete | producer/destination parcial | `PARCIAL` |
| J29 | notification settings → permission/toggles | persistence y denied | `YA` |
| J30 | settings → blocked users → unblock | missing UI | `NO` |
| J31 | settings → delete account | absent | `NO` |
| J32 | Baúl → card like/visit/huella/match | feature/legacy states | `PARCIAL` |
| J33 | events → calendar/reminder/join | services y popup | `PARCIAL` |
| J34 | admin → reports → sanction/status/chat | user status sparse | `YA` |
| J35 | login/chat → sanctions → denial/mute/ban | visible | `YA` |
| J36 | network loss → offline → reconnect | global notice; parity variable | `PARCIAL` |

**Bloqueo:** `UserActionsModal` → `window.confirm` → `blockService.blockUser` → toast. `ChatPage` usa `isBlocked/isBlockedBetween` y algunos sends devuelven `BLOCKED`; no hay evidencia suficiente para eliminar favorito, ocultar OPIN/comentarios, excluir discovery, purgar notificaciones/presencia, cerrar conversación, ocultar media, mostrar unblock o definir la vista recíproca.

**Eliminación de cuenta:** no hay entry point ni service method conectado; quedan sin definir perfil, OPIN, comentarios, mensajes, favoritos, bloqueos, reportes, media, notificaciones, presencia, reactivación y registro posterior.

# Anexo D — Máquina de estados relacionales

```mermaid
stateDiagram-v2
  [*] --> strangers
  strangers --> viewed: open profile / click avatar
  viewed --> liked: OPIN/Baúl like
  viewed --> favorited: addToFavorites
  favorited --> viewed: removeFromFavorites
  viewed --> invite_sent: sendPrivateChatRequest
  invite_sent --> invite_received: notification subscription
  invite_received --> private_active: accept
  invite_received --> strangers: reject
  invite_sent --> strangers: timeout/close (UI not proven)
  invite_sent --> blocked_pending: block while pending (not proven)
  private_active --> blocked: blockUser
  blocked --> viewed: unblockUser (service exists; UI absent)
  viewed --> reported: createReport
  private_active --> reported: report participant/message (UI partial)
  liked --> private_active: open private CTA
```

`liked` es like de OPIN/Baúl; `favorited` es perfil guardado. No deben fusionarse.

| A bloquea a B | Evidencia/estado |
|---|---|
| A/B ve perfiles | matriz completa no demostrada; `getPublicProfileExtended` puede seguir abriendo |
| Mensajería | algunos caminos devuelven `BLOCKED`; reciprocidad exacta parcial |
| Discovery | no hay filtro único documentado |
| Conversación existente | cierre/preservación no especificados |
| OPIN/comentarios | consecuencia UX no definida (`NO_EXISTE`) |
| Favoritos/likes | no hay limpieza visible |
| Invitación pendiente | cancelación/invalidación no visible |
| Notificaciones/presencia/media | purge, privacidad y ocultación no probados |
| Desbloquear | `unblockUser` existe, sin botón/lista |

| Estado de invitación | Trigger / servicio | Resultado |
|---|---|---|
| `no_relationship` | user action / `UserActionsModal` | CTA privado con gates |
| `invite_sent` | `sendPrivateChatRequest` | modal sender; auto-close 5 s |
| `invite_received` | notification / invite toast/modal | accept/reject; auto-close 10 s |
| `private_active` | accept / `getOrCreatePrivateChat` | ventana persistente |
| `rejected` | `respondToPrivateChatRequest(false)` | feedback; reenvío no claro |
| `cancelled` | no trigger encontrado | `NO_EXISTE` |
| `expired` | timers/local memory | persistencia UX parcial |
| `duplicate` | service guards/limits | visual no uniforme |
| `blocked_pending` | block durante request | `INCIERTO` |
| `reported_pending` | report request/user | `INCIERTO` |

| Acción | Efectos visibles | Efectos faltantes |
|---|---|---|
| Like | toggle/contador y match Baúl según servicio | notificación social uniforme |
| Favorite | toast, lista, límite 15, remove | notificación y bloqueo cruzado |
| Report | `reports`, admin inbox, success/error | status al reportante, duplicate safeguard, OPIN/private/media |
| Block | confirm/toast, algunos sends bloqueados | matriz completa, unblock, cleanup |
| Delete OPIN | soft delete y filtro active | notificaciones/invites derivados |
| Delete message | borrado y media en algunos paths | placeholder uniforme y paridad private/public |
| Accept invite | private chat, unread/read/presence | dedupe y expiry |
| Delete account | nada | cadena completa de consecuencias |

# Anexo E — Especificación consolidada para Magic Patterns

## Tesis y navegación futura

Chatactivo es la red social de lo que está pasando ahora: entrar, descubrir con quién vale la pena hablar ahora, pasar de OPIN a reacción, conversación y conexión privada.

```mermaid
flowchart TD
  Landing[Landing / SEO] --> Auth[Acceso / Registro]
  Landing --> Chat[Chat principal]
  Auth --> Home[Home / Lobby]
  Home --> Chat
  Home --> Opin[OPIN]
  Home --> Baul[Baúl]
  Chat --> Profile[Perfil público]
  Opin --> Profile
  Baul --> Profile
  Profile --> Private[Invitación / Chat privado]
  Chat --> Private
  Opin --> Private
  Home --> Own[Mi perfil]
  Own --> Settings[Ajustes y seguridad]
  Settings --> Blocked[Usuarios bloqueados]
  Settings --> Delete[Eliminar cuenta]
  Settings --> Notifications[Notificaciones]
```

## Prioridad del prototipo

| Prioridad | Must exist | Variantes obligatorias | Evidencia actual |
|---|---|---|---|
| P0 | landing → guest/auth → chat | first/returning, age gate, redirect | SEO/Auth/Guest |
| P0 | login/register | invalid, banned, network, duplicate, norms | AuthContext/AuthPage |
| P0 | public room | empty/loading/offline/reconnect/unread/typing | ChatPage/Messages/Input |
| P0 | profile action sheet | private/favorite/comment/block/report/guest | UserActionsModal |
| P0 | invite state machine | sent/received/accept/reject/expiry/duplicate | request modal/toast/social |
| P0 | private chat | text/photo/reply/receipts/typing/failure/blocked | PrivateChatWindowV2 |
| P0 | OPIN | active/paused/closed/deleted/reaction/comment error | feed/composer/comments |
| P0 | account deletion | warning/reauth/final/post-delete | gap actual |
| P0 | blocked users/unblock | list/empty/confirm/restored relationship | gap actual |
| P0 | report | user/message/OPIN/comment/private/media/status | modal actual parcial |
| P1 | own profile/media | edit/cancel/upload/crop/delete photo | profile/services |
| P1 | favorites | list/empty/max 15/removed user | profile/favorites |
| P1 | notifications | social/system/private/badge/read/delete/destination | panels/services |
| P1 | Baúl/admin moderation | card/match/activity; reports/sanctions/tickets | services/pages |
| P2 | PWA/offline/push | install/denied/reconnect | PWA/offline components |

## Current truth vs recommendation

| Área | CURRENT_PRODUCT_TRUTH | CHAT2_REDESIGN_RECOMMENDATION |
|---|---|---|
| Auth | Firebase/Supabase email/password, guest anonymous, edad/rol/normas | entry única, redirect preservado, recovery y session state visibles |
| Home | lobby mixto con feature flags y legacy CTAs | dashboard “Ahora”: personas, room, OPIN pulse, inbox |
| Chat | room realtime, moderación, presencia y widgets | shell único con state strip y progressive disclosure |
| Profile actions | private/favorite/comment/block y report parcial | action sheet de seguridad con consecuencias y undo seguro |
| Block | service y guards; efecto cruzado no documentado | matriz explícita, discovery/mensajes/invites y ubicación de unblock |
| Report | seis motivos desde chat | wizard contextual, duplicate protection y destino de estado |
| OPIN | feed, intent statuses, reactions/comments | pulse live con estados e invitación privada explícitos |
| Private | ventana persistente, inbox, requests, typing, receipts | inbox-first móvil y estados sent/received/pending/blocked |
| Media | compresión/upload multi-superficie; parity incierta | contrato compartido MIME/size/progress/cancel/retry/viewer/privacy |
| Notifications | social/private/system panels | destinos tipados, unread/read/delete, stale destination |
| Legal | policy page, footer y aceptación en registro | safety center desde cada acción de riesgo |
| Premium | página informativa y límites; sin checkout | secundario hasta tener entitlement; no inventar checkout |
| Selective reveal | no equivalente encontrado | concepto futuro: blur, reveal explícito, revoke, signed original |

## Matriz de estados del prototipo

```mermaid
flowchart LR
  Happy[Happy path] --> Loading
  Happy --> Empty
  Happy --> Error
  Happy --> Permission
  Happy --> Blocked
  Happy --> Deleted
  Happy --> Offline
  Offline --> Reconnecting --> Happy
```

Incluir `loading`, `empty`, `error`, `permission denied`, `not found`, `blocked`, `deleted user/content`, `offline`, `reconnecting`, `retry`, unread, pending, typing, upload progress y moderation placeholder.

No crear checkout Premium, selective reveal ni foro activo sin evidencia. Mantener separadas las etiquetas “actual” y “recomendado”. El estado actualizado de completitud queda documentado en el Anexo F.

---

# Anexo F — Cierre de completitud y reconciliación de hallazgos

## F.1 Método, alcance y veredicto

Esta pasada aplica el prompt `CHATACTIVO_CHAT2_01_MASTER_FLOW_COMPLETENESS_CLOSURE` sobre el árbol existente. Fue una inspección estática y de solo lectura: búsquedas de texto, lectura de componentes/servicios/migraciones, inventario de rutas y controles, hashes de evidencia y la suite contractual existente. No se crearon cuentas, no se enviaron mensajes/reportes/uploads, no se ejecutaron escrituras remotas y no se tocaron código de producto, backend, esquema, RLS, RPC, CH-01, commits, push ni deploy.

**Veredicto final:** `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`.

La auditoría técnica queda cerrada porque cada hueco P0 tiene ahora una verdad observable, una capacidad backend explícita o una ausencia demostrada. Persisten decisiones de producto que no se pueden inferir del código: semántica de borrado, alcance exacto del bloqueo, cobertura de reportes que hoy no tiene trigger, expiración/cancelación de invitaciones, limpieza de media, preferencias de notificaciones y paridad final móvil. No queda un `INCIERTO` P0 sin dueño; los `INCIERTO` residuales son preguntas de decisión o de validación visual/runtime, no afirmaciones inventadas.

### F.1.1 Conteo consolidado después del cierre

| Métrica | Resultado revalidado | Lectura |
|---|---:|---|
| Entradas `<Route>` | 113 | incluye aliases, trailing slash, legacy y dev-only |
| Archivos JSX en páginas/componentes | 195 | inventario estático |
| Superficies modal/drawer/sheet/dialog/toast/prompt nombradas | 45 | heurística por nombre de archivo; no equivale a instancias montadas |
| Pantallas catalogadas | 44 | Anexo B |
| Journeys catalogados | 36 | Anexo C |
| Afirmaciones de capacidad de la primera pasada | 149 | se conservan como histórico |
| `YA_EXISTE` / visual / parcial / no / no aporta / incierto históricos | 58 / 21 / 27 / 16 / 8 / 19 | no se reescriben para no perder trazabilidad |
| `INCIERTO` P0 después del cierre | **0** | cada P0 tiene verdad actual o decisión explícita |
| Decisiones de producto requeridas | 12 | F.7 |
| Capacidades backend sin UI final | 9 | F.4 |
| UI sin backend/resultado completo | 5 | F.4 |
| Tests contractuales | **7 archivos, 70/70** | `npm test` ejecutado en esta pasada |

## F.2 Matriz de verdad actual por dominio

### F.2.1 Cuenta: eliminación y recuperación de contraseña

| Capacidad | CURRENT_PRODUCT_TRUTH | Evidencia | Clasificación de cierre |
|---|---|---|---|
| Eliminar cuenta desde UI | No hay ruta, CTA, modal, confirmación ni reautenticación. El texto “Derecho al Olvido” de `GamingLandingPage` es marketing y no una operación. | búsquedas en `src`; no aparece `deleteAccount`/`deleteUser` de auth | `NO_UI` |
| Borrado de perfil en Supabase | Existe política `profiles_delete_self` (`id = auth.uid()`). `profiles.id` referencia `auth.users(id) ON DELETE CASCADE`; filas dependientes de perfil usan cascades o `SET NULL` según tabla. | `202608270004_rls_storage_realtime.sql`, `202608270001_identity_profiles.sql`, `202608270002_chat_private_moderation.sql`, `202608270003_opin_baul_media.sql` | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Borrado de identidad `auth.users` | No se encontró llamada cliente ni función/RPC de administrador que elimine la identidad. Borrar `profiles` no prueba que la cuenta Auth quede eliminada. | `supabaseAuthService.js` exporta login/logout/recovery/update, no delete | `TECHNICAL_GAP` |
| Cascada de datos | Mensajes públicos/privados, membresías, presencia, notificaciones, bloqueos, reportes del denunciante, tickets y varias filas sociales dependen de perfil; reportes sobre el usuario y targets de moderación tienen `SET NULL` en partes del esquema. El objeto físico de Storage no tiene limpieza demostrada. | migraciones 001–004 y 002 | `CURRENT_TRUTH_WITH_PRODUCT_DECISION` |
| Recuperar contraseña | `resetPassword(email)` llama `auth.resetPasswordForEmail` con redirect `/reset-password`; `updatePassword` existe. No existe ruta ni pantalla `/reset-password`. | `src/services/supabaseAuthService.js`, `src/App.jsx`, `AuthPage.jsx` | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Reautenticación, token inválido/expirado y retorno | No hay estados UI observables. | ausencia de ruta/componente | `PRODUCT_DECISION_REQUIRED` |

**Decisiones necesarias:** si eliminar cuenta borra identidad o solo perfil, qué datos se anonimizan, cómo se limpian objetos Storage, si existe ventana de gracia, cómo se informa el cascado de OPIN/comentarios/favoritos/bloqueos/reportes/tickets/Baúl, y qué UX cubre recuperación inválida/expirada.

### F.2.2 Bloqueo y desbloqueo

| Superficie | CURRENT_PRODUCT_TRUTH | Clasificación |
|---|---|---|
| Crear bloqueo | `UserActionsModal`, `UserProfileModal`, chat privado y Baúl invocan `blockUser`; hay confirmación/toast. RLS exige que el actor sea `blocker_id`. | `YA_EXISTE` |
| Consultar relación | `isBlocked`, `isBlockedBetween` y suscripción de bloqueados existen. | `BACKEND_CAPABILITY` |
| Mensajería privada | `get_or_create_direct_conversation`, `send_private_request`, `send_private_message` y replies consultan ambos sentidos y levantan `BLOCKED`. | `YA_EXISTE_TECHNICALLY` |
| OPIN, comentarios y Baúl | `opinService`, `tarjetaService` y acciones sociales también consultan `isBlockedBetween` en operaciones relevantes; no se demostró una política única de ocultamiento retroactivo del feed ya cargado. | `EXISTE_PARCIAL` |
| Descubrimiento/presencia/favoritos/notificaciones | No existe una regla central que purgue o filtre todas estas listas al crear el bloqueo. | `PRODUCT_DECISION_REQUIRED` |
| Desbloqueo | `unblockUser` y delete RLS existen, pero no hay lista de bloqueados, entry point, confirmación ni estado restaurado en UI. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Bloquear con conversación abierta | Se rechazan nuevos accesos/envíos; no se define si el hilo existente se cierra, se conserva en solo lectura o se oculta. | `PRODUCT_DECISION_REQUIRED` |
| Desbloquear | La fila puede desaparecer y las RPC futuras dejan de devolver `BLOCKED`; no hay UX para reanudar ni criterio de historial. | `PRODUCT_DECISION_REQUIRED` |

### F.2.3 Reportes y moderación

| Target | Trigger/UI actual | Backend/destino | Cierre |
|---|---|---|---|
| Usuario público | `ReportModal` desde chat y `DenunciaModal` desde Centro de Seguridad/Footer cuando `LobbyPage` escucha el evento. | `createReport` inserta `reported_user_id`, razón, detalle y notifica al denunciante. | `EXISTE_PARCIAL` |
| Mensaje público | `ReportModal` recibe `messageId`; admin puede revisar/eliminar. | `reports.message_id`, `getAllReports`, `admin_update_report_status`. | `EXISTE` |
| Participante privado | `PrivateChatWindow` abre report dialog y reporta al participante con `context: private_chat`. | `reported_user_id`; seguimiento en notificación/admin. | `EXISTE_PARCIAL` |
| Mensaje privado específico | El diálogo privado no pasa `privateMessageId`; la columna/backend sí existe. | `private_message_id` disponible en esquema/servicio. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| OPIN/post | No se encontró trigger de reporte en card/feed/composer. | La tabla report admite target, pero no hay entry point. | `NO_UI` |
| Comentario/perfil photo | No se encontró trigger contextual. | No hay flujo de adjuntar evidencia ni target normalizado probado. | `NO_UI` |
| Media pública/privada | El botón de evidencia de `DenunciaModal` dice “Función en desarrollo”; no hay reporte sobre imagen/video desde visor. | Upload de media existe por otros motivos, no como evidencia de denuncia. | `NO_UI` |
| Motivos/validación | General: Acoso, Violencia, Drogas, Ventas, Otras + descripción/usuario; chat: seis motivos, sin texto libre. | Inserción requiere sesión Supabase. | `EXISTE_PARCIAL` |
| Guest | `ReportModal` redirige a `/auth`; `DenunciaModal` queda deshabilitada o devuelve error si Supabase/auth no está disponible. | No hay política única de guest. | `PRODUCT_DECISION_REQUIRED` |
| Duplicados | No se encontró constraint o deduplicación explícita por denunciante/target/ventana. | Servicio acepta nuevas filas. | `PRODUCT_DECISION_REQUIRED` |
| Seguimiento del denunciante | `getUserReports` y notificaciones de recepción/estado existen; no hay historial de reportes de usuario dedicado. | `reportService.js`, `ReportStatusDropdown`. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Admin | `AdminPage`/`ReportStatusDropdown` listan, resuelven/descartan y notifican. | RPC admin y auditoría de moderación. | `YA_EXISTE_ADMIN` |

### F.2.4 Invitación privada y máquina de estados

| Estado/transición | Supabase directo | Firestore/grupo/UX | Cierre |
|---|---|---|---|
| Enviar | RPC `send_private_request`; evita duplicado pendiente en la misma dirección y bloquea ambos sentidos. | Toast/modal muestran “enviada”. | `YA_EXISTE` |
| Recibir | Notificación persistida `private_request`; panel permite aceptar/rechazar. | Toast se auto-cierra a 10 s, pero no borra la fila. | `YA_EXISTE` |
| Aceptar | RPC crea/recupera conversación y marca `accepted`; envía `private_request_accepted`. | Abre privado. | `YA_EXISTE` |
| Rechazar | RPC marca `rejected`; no crea conversación. | Panel muestra rechazado. | `YA_EXISTE` |
| Reenviar después de rechazo | El índice único solo cubre `pending`; el RPC permite una nueva solicitud posterior. No existe copy/CTA dedicado de “reenviar”. | Sin botón explícito. | `EXISTE_PARCIAL` |
| Cancelar por emisor | No hay RPC/UI observado que marque `cancelled` para la solicitud directa. | `cancelled` existe en check de tabla, pero no en el journey. | `BACKEND/SCHEMA_WITHOUT_UI` |
| Expiración directa | `private_requests` no tiene `expires_at` ni job/trigger de timeout. | El cierre visual de toast/modal no expira la solicitud. | `PRODUCT_DECISION_REQUIRED` |
| Expiración de grupo | Firestore guarda `expiresAtMs` y la respuesta rechaza/actualiza si expiró. | Corresponde a invite de grupo legacy/provider, no a RPC Supabase directo. | `EXISTE_PROVIDER_ESPECÍFICO` |
| Bloqueo mientras pendiente | El envío/aceptación consulta bloqueo al momento de ejecutar; no se observó transición automática `pending → blocked` ni notificación de cancelación. | Sin estado visual uniforme. | `PRODUCT_DECISION_REQUIRED` |
| Conversación ya existente | `get_or_create_direct_conversation` recupera la misma conversación y reabre la membresía. | Inbox/chat no presenta un estado único de “ya conectado”. | `EXISTE_PARCIAL` |

### F.2.5 Chat privado, media y estados de fallo

`PrivateChatWindowV2` conecta texto, reply, typing, receipts, historial paginado, emoji, selector de imagen y `uploadPrivateChatPhotoToSupabase`. El servicio limita entrada a 10 MB, comprime a aproximadamente 140 KB y 960 px, y la migración SQL limita media de mensaje a 143 360 bytes. Las URLs firmadas se renuevan; si fallan, la UI muestra `Imagen no disponible`.

| Caso | Verdad actual | Cierre |
|---|---|---|
| Upload válido | Existe picker, compresión, envío optimista y persistencia. | `YA_EXISTE` |
| MIME/tamaño inválido | Servicio valida MIME/tamaño; el estado visual de error está en el flujo V2, pero no hay contrato único entre todas las superficies. | `EXISTE_PARCIAL` |
| Cancelar/reintentar upload | El picker puede cancelarse; no se encontró un CTA de retry/cancel uniforme después de un fallo. | `PRODUCT_DECISION_REQUIRED` |
| URL firmada expirada | `refreshSignedMediaUrl` y estado de imagen fallida existen. | `EXISTE_PARCIAL` |
| Eliminar media/mensaje privado | `deleteSupabaseMedia` y soporte de borrado existen en servicio/RPC; V2 no expone una acción completa verificable para todos los mensajes. | `BACKEND_CAPABILITY_WITHOUT_UI` |
| Usuario eliminado | FKs pueden borrar filas relacionadas y las queries excluyen `deleted_at`; no se probó limpieza física de Storage. | `CURRENT_TRUTH_WITH_PRODUCT_DECISION` |
| Bloqueo durante hilo abierto | Nuevos sends/open/request se bloquean; lectura/historial y cierre visual no están normados. | `PRODUCT_DECISION_REQUIRED` |
| Guest | Límite de texto y CTA de registro; no fotos/emoji en privado guest. | `YA_EXISTE_WITH_LIMIT` |

### F.2.6 Notificaciones: productor → destinatario → destino

| Tipo/productor | Destinatario | Badge/read/delete | Destino actual | Estado |
|---|---|---|---|---|
| `private_chat_request` / `send_private_request` | recipient | bell + panel; marcar leído, borrar, aceptar/rechazar | panel de solicitudes; aceptar abre privado | `COMPLETO` |
| `private_chat_accepted` / `respond_private_request` | requester | bell/panel; read/delete | abre o permite abrir conversación si `conversation_id` | `EXISTE_PARCIAL` |
| `direct_message` / social/private service | recipient | bell/panel; read/delete | privado si `chatId`; sin `chatId` queda sin navegación | `DESTINO_CONDICIONAL` |
| `private_group_invite_request` y estados de grupo | recipient/participantes | Firebase toast/panel según provider; Supabase lanza `GROUP_INVITES_PENDING_SUPABASE_SCHEMA` | no hay destino Supabase completo | `BACKEND/PROVIDER_GAP` |
| `opin_reply` | autor del OPIN | bell/panel; read/delete | `/opin?postId=...&openComments=1` | `COMPLETO` |
| `profile_comment` | propietario de perfil | productor social; panel específico no consistente | no se observó destino único | `NOTIFICATION_WITHOUT_DESTINATION` |
| reporte recibido/estado | reporter | `createReport`/admin insertan system notification; read/delete en panel de sistema | modal/panel, sin deep link de caso | `DESTINO_INFORMATIVO` |
| `ticket_reply`/`ticket_resolved` | dueño del ticket | panel; read/delete | navega `/tickets/:id`, pero App declara `/admin/tickets/:ticketId`; destino potencialmente stale | `STALE_DESTINATION` |
| system welcome/update/news/broadcast | usuario o audiencia | panel de sistema; read/delete; links opcionales | link si existe; sin link abre detalle/modal | `COMPLETO_CONDICIONAL` |
| match/like/Baúl y productores no emitidos | actor relacionado | no se encontró productor Supabase único para cada caso | sin badge/destino uniforme | `PRODUCT_DECISION_REQUIRED` |

Conteo mínimo cerrado: **4 familias de notificación sin destino dedicado o con destino no confiable** (`profile_comment`, respuesta privada sin `chatId`, reportes sin deep link, y grupos Supabase pendientes), más **1 destino stale** (`/tickets/:id`). La operación read/delete sí existe en los paneles; la ausencia de destino no se oculta como “completo”.

### F.2.7 Paridad desktop/mobile

| Capacidad | Desktop | Mobile | Resultado |
|---|---|---|---|
| Chat público | Header/sidebar, input, acciones de mensaje | `ChatBottomNav`, sheets, input adaptado, acciones de mensaje | mismo backend; layout y densidad distintos |
| Inbox privado | acceso desde header/panel y ventana | inbox sheet/quick access y ventana full width | `EXISTE_PARCIAL`: no todos los estados tienen entrada móvil dedicada |
| OPIN | nav Header, feed/card/comments | bottom nav y feed responsive | misma ruta/servicio; report trigger sigue ausente en ambos |
| Baúl | Header/lobby/card | item condicional en bottom nav | parity depende de feature flag |
| Perfil/Avatar | menú global, perfil propio/público | menú global y hojas responsive | acciones principales iguales; unblock/recovery faltan en ambos |
| Notificaciones | bell + panel | bell/header; no hay tab móvil exclusivo | mismo panel, menor discoverability móvil |
| Reporte/Centro de Seguridad | footer/lobby y acciones de chat | acciones de chat; footer puede quedar fuera de viewport | no hay trigger universal por superficie |
| Ajustes | `AjustesModal`/notificación settings | mismo modal responsive | settings completo aún no existe |
| Media privada | V2 desktop y responsive | V2 `isMobile`, picker/visor adaptado | contrato técnico compartido; retry/delete no uniforme |

No se puede declarar paridad 100%: las diferencias restantes son entry points y estados ausentes, no solo CSS. El prototipo debe conservar la misma verdad backend y hacer visibles estos estados antes de reclamar equivalencia.

## F.3 Inventario de controles secundarios y superficie requerida

| Familia | Controles observados | Dependencia/estado | Requisito de prototipo |
|---|---|---|---|
| Header/global | Chat, OPIN, Baúl, bell, avatar, theme, logout, perfil, cambiar foto, ajustes de notificación, admin | globales; algunos condicionales por auth/rol | conservar orden, permisos y destinos |
| Lobby/Footer | cards de chat/OPIN/Baúl, eventos, nearby, settings, Centro de Seguridad | varios “Próximamente”; `openDenunciaModal` depende de listener de `LobbyPage` | representar enabled/disabled y ruta efectiva |
| Chat público | emoji, frases rápidas, foto, voz futura, reply, chips rol/comuna, checklist, send, reaction, delete/report | voz y algunas shortcuts son placeholders; delete admin/owner según provider | estados keyboard/mobile, permiso y error |
| Chat privado V2 | minimizar/cerrar, contact share accept/reject/revoke, historial, emoji, photo, reply por swipe, visor signed URL | profile comments y group invites lanzan errores de schema en Supabase | estados pending/accepted/expired/blocked/failure |
| Perfil/acciones | private, favorite, comment, block, report, edit, upload/crop/delete avatar, verify, ticket, FAQ | unblock/delete-account/recovery ausentes | action sheet de seguridad y consecuencias |
| OPIN | reacción, comentario, edit/delete propio, status, Baúl, invite privado | report de post/comentario no tiene trigger | añadir solo cuando exista contrato/backend acordado |
| Notificaciones | search, pin local, read/all, delete/all, accept/reject request | destino ticket stale; varias notificaciones no navegan | destino tipado o estado sin destino explícito |
| Admin | tabs, report status, sanction, open chat, tickets, analytics, broadcast | admin-only; no confundir con user journey | prototipo separado de usuario final |
| Legacy/dev | `/chat-secondary`, forum redirects, `/test`, landing aliases, simulation controls | dead/legacy/dev-only | etiquetar como legacy/dead; no diseñar como core |

## F.4 Orfandad consolidada y consecuencias cross-feature

### Backend con UI incompleta (9)

1. `resetPassword`/`updatePassword` sin pantalla ni ruta de recovery.
2. `unblockUser`/suscripción de bloqueados sin lista ni entry point.
3. `getUserReports` sin historial del denunciante.
4. `deleteSupabaseMedia` sin acción uniforme de borrado de media privada.
5. `private_message_id` en reportes sin selector de mensaje privado.
6. `respondToPrivateChatContactShare` completo en RPC pero secundario y no equivalente a invitación de chat.
7. `sendProfileComment` en Supabase termina en `PROFILE_COMMENTS_PENDING_SUPABASE_SCHEMA`.
8. `respondToPrivateGroupInvite` en Supabase termina en `GROUP_INVITES_PENDING_SUPABASE_SCHEMA`.
9. política de delete-self de `profiles` sin operación de eliminación de identidad Auth ni limpieza Storage.

### UI sin backend/resultado completo (5)

1. `AvatarMenu.handleReport` muestra “próximamente” en la rama guest.
2. Evidencia fotográfica de `DenunciaModal` es botón TODO.
3. Reportar OPIN, comentario, foto de perfil y media no tiene trigger contextual.
4. `AjustesModal` presenta capacidades futuras sin una ruta de settings completa.
5. Premium/checkout y selective reveal siguen siendo marketing/prototipo, no capacidades actuales.

### Consecuencias cerradas

| Acción | Consecuencia demostrada | Consecuencia que requiere decisión |
|---|---|---|
| Bloquear | impide nueva conversación, request, send y varias acciones sociales con `BLOCKED`; fila de bloqueo persiste | ocultar discovery/feed/historial, purgar notificaciones/favoritos, estado de hilo abierto y reanudación al desbloquear |
| Desbloquear | RPC/servicio puede eliminar la fila; futuras guardas dejan de bloquear | entry point, confirmación, qué historial y listas se restauran |
| Reportar | inserta caso y notifica al reporter; admin cambia estado | cobertura de targets sin trigger, dedupe, evidencia y deep link de seguimiento |
| Eliminar cuenta | cascadas de filas de perfil están definidas en schema | auth identity, anonimización, Storage, gracia y copy de pérdida de datos |
| Aceptar invitación | crea/recupera conversación, marca accepted, notifica requester | expiración directa, cancelación, bloqueo mientras pending, “already connected” |
| Eliminar media | soporte de servicio/SQL existe en ciertas superficies | CTA, retry, cleanup Storage y placeholder semántico de borrado |

## F.5 Reconciliación de clasificaciones iniciales

La primera pasada marcó 19 capacidades `INCIERTO` porque faltaba separar “no observado” de “no existe”. Con la evidencia de cierre, se normalizan así:

| Grupo histórico | Resolución actual |
|---|---|
| eliminación de cuenta | `NO_UI` + capacidad schema; decisión de producto pendiente |
| recovery password | `BACKEND_WITHOUT_UI`; ruta/pantalla ausentes |
| bloqueo cruzado | guardas técnicas confirmadas para privado, requests y operaciones sociales; efectos de listas/historial siguen siendo decisiones |
| reportes | cobertura presente para usuario/mensaje público/participante privado; targets OPIN/comentario/media y evidencia son ausencias explícitas |
| invitaciones | directo Supabase: pending/accepted/rejected y dedupe; sin expiry/cancel; grupo Firestore sí tiene expiry |
| media privada | upload/compresión/signed URL/failure confirmados; retry/delete/cross-surface parity incompletos |
| notificaciones | registry/panel/read/delete confirmados; destinos faltantes/stale enumerados |
| mobile parity | shell responsive confirmado; entry points y estados no equivalentes enumerados |

Por lo tanto, los `INCIERTO` residuales ya no representan falta de lectura. Se convierten en `PRODUCT_DECISION_REQUIRED`, `BACKEND_CAPABILITY_WITHOUT_UI`, `NO_UI`, `STALE_DESTINATION` o `VISUAL_RUNTIME_VALIDATION`, según la tabla correspondiente.

## F.6 Baseline, hashes y revalidación

| Control | Resultado |
|---|---|
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| Estado | `MOVING_BASELINE`; el árbol ya tenía cambios CH-01 y artefactos no rastreados; no se hizo reset/clean |
| Suite | `npm test`: 7 archivos, 70 tests, **70 passed** en 10.45 s |
| Artefacto generado por test | `public/version.json` se restauró al contenido de HEAD después de la ejecución; no queda como cambio de auditoría |
| Cambios de producto en el cierre | 0 |

Hashes SHA-256 de evidencia leída durante el cierre:

```text
src/App.jsx                                      4E03C7AD2462D216BD09ABAF6CFA7EA8E0CAC32E7D6BFEAEC0DCB08ED12AF0AC
src/components/chat/UserActionsModal.jsx         37EF52D626C8671CB20FD81337B809CC37E3F8479AD4F8CF5C1A3EE47B4E1558
src/components/chat/PrivateChatWindowV2.jsx      A93D990A7F4ABFAA054FD3D29746353FB3BF2A77EBC5BAD24F80AC99652DE613
src/components/lobby/DenunciaModal.jsx            5DAC43D94E1C7AAEC828AF592006DD2A7686D7D12B8BA39F89BC91E9244F69D6
src/services/reportService.js                    6F601958D9B29D7D073AFEB13F8D4AA4ECD37FAB85EBDE3B794F71DD643DD452
src/services/blockService.js                     32581EF4865C35681E780EEBBF59FFB5D02E3F59765DE9E531EE3652EB294415
src/services/supabasePrivateChatService.js       DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C
src/services/supabaseMediaService.js             D6A1939B10E9A09423EB3CF7E7842971E219A1AEA09E5DF47992638AA6C57FFA
src/components/notifications/NotificationsPanel.jsx E29FB3FDE06D074CB384FF5B808F82F099C055238DB58271C32AAB83C2BE74DD
src/services/supabaseAuthService.js              A48440C99D10DD4E2D8EF3B80ABAA2B1D94B9BCEF9289DE3ABD90DE1AE43B28C
supabase/migrations/202608270002_chat_private_moderation.sql 59529C7E2C402C2CDF4BF31D840F66E71ADFAA55BA534A78BF564A261F113397
supabase/migrations/202608270004_rls_storage_realtime.sql    5E46B6861D165B66AAEDF021024594EDFEBD7869459A08DE59542D258AC33BE8
supabase/migrations/202608270006_private_chat_rpc.sql        9680F0C5D87B143887B9F49A668FD3DAC466D94704C4CD84C68313E3A7AF8FD7
supabase/migrations/202608270008_private_contacts.sql        7DB1C04FF55D2338CC2EFD176DA3601493CA5ACBFF9677DCAECD22F0B08F98DD
supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql 5445EAF722A7B9206F918A5A76A8EBA2A4133624DE67803E068F08FC055C549B
```

## F.7 Decisiones de producto requeridas antes del prototipo final

1. ¿Eliminar cuenta borra `auth.users`, anonimiza, o inicia una gracia reversible?
2. ¿Qué datos conserva/anonymiza/elimina: OPIN, comentarios, favoritos, bloqueos, reportes, tickets, Baúl, mensajes y media Storage?
3. ¿Dónde vive la lista de bloqueados y qué reaparece al desbloquear?
4. ¿Bloquear oculta historial, presencia, discovery, favoritos y notificaciones o solo impide acciones nuevas?
5. ¿Se reportan OPIN, comentarios, avatar y media? ¿Qué dedupe y evidencia exige el equipo de moderación?
6. ¿El mensaje privado se reporta como unidad seleccionable o solo el participante?
7. ¿Las solicitudes directas expiran, se pueden cancelar y se puede reenviar después de rechazar?
8. ¿Qué ocurre con una solicitud pendiente al bloquear, borrar cuenta o cerrar la conversación?
9. ¿Cuál es el contrato único de upload: MIME, peso, compresión, retry, cancelación, borrado y Storage cleanup?
10. ¿Cada tipo de notificación tiene deep link, o se acepta un estado informativo sin navegación?
11. ¿Qué entry points móviles son obligatorios para notificaciones, seguridad, Baúl e inbox?
12. ¿Se autoriza el handoff de Magic Patterns solo con verdad actual, o después de resolver estas decisiones?

## F.8 Estado de handoff

La documentación consolidada ya contiene el mapa actual, las 44 pantallas, los 36 journeys, la máquina de relaciones, la especificación de estados y las reconciliaciones de cierre de los Anexos F y G en **un solo Markdown**. El estado técnico de CHAT2-01 sigue siendo `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`; el Anexo G añade la auditoría forense de capacidades ocultas, legacy y latentes sin alterar esa verdad actual. No se debe presentar checkout Premium, foro activo, eliminación de cuenta, unblock, reportes de OPIN/media ni expiry/cancel de invitaciones como capacidades existentes. La implementación de reveal selectivo encontrada en Baúl queda documentada como superficie oculta y condicionada, no como capacidad pública actual.

# Anexo G — Auditoría forense de features ocultas, legacy y latentes (CHAT2-02)

## G.1 Veredicto y método

Este anexo responde a `CHATACTIVO_CHAT2_02_HIDDEN_LEGACY_LATENT_FEATURES_FORENSIC_AUDIT` y permanece dentro de este mismo Markdown. La revisión fue estática, de solo lectura, sobre el árbol actual, imports y rutas, servicios, hooks, contextos, flags, variables de entorno, migraciones SQL, assets, pruebas y el historial Git local. No se hicieron lecturas de tablas remotas, consultas de Firebase/Supabase, escrituras, migraciones, resets, limpieza, commits, pushes ni deploys.

El veredicto de completitud forense es `CHAT2_02_HIDDEN_FEATURES_AUDIT_PASS`: no queda una familia de código relevante sin clasificar. Cuando el repositorio contiene el contrato pero no se consultó el entorno remoto, la clasificación explícita es `SCHEMA_ONLY` o `UNKNOWN_REMOTE_NOT_QUERIED`; eso limita la certeza sobre filas reales, pero no deja sin auditar la capacidad. Los conteos de esta sección son conteos de capacidades, no de archivos; una capacidad puede tener varias etiquetas técnicas.

## G.2 Conteo consolidado

| Indicador requerido | Conteo | Lectura operativa |
|---|---:|---|
| Implementado pero oculto | 10 | Existe UI o servicio utilizable, pero la ruta actual, el montaje o una condición evita su exposición. |
| Desactivado por flag | 2 | `ENABLE_BAUL=false` y `ENABLE_PRIVATE_TYPING=false`. |
| Histórico con datos/contrato | 12 | Hay tabla, RPC, colección o servicio; el estado de filas remotas es desconocido. |
| Firebase legacy | 8 | Ramas históricas todavía presentes; no todas son muertas porque auth/Firebase siguen siendo el proveedor por defecto. |
| Backend Supabase sin UI actual | 9 | RPC, tabla o servicio sin una superficie de usuario completa en el shell vigente. |
| Parcial recuperable | 11 | Hay una ruta técnica clara, pero faltan una decisión, un montaje, una migración o un contrato de estado. |
| Idea a medias | 8 | Hay prototipo, placeholder, comentario o una sola capa sin journey completo. |
| Dead/unreachable | 10 | Redirección, componente sin consumidor real, backup o asset histórico sin camino de producto. |
| Recuperar ahora | 2 | Baúl y Esencias, sujeto a las decisiones de seguridad y ubicación descritas abajo. |
| Soporte del núcleo | 8 | Contacto seguro, moderación/reportes, notificaciones, verificación, PWA/push, recompensas, eventos y favoritos. |
| Candidatos a tercer pilar | 0 | Ninguna capacidad tiene hoy evidencia suficiente para competir con chat + OPIN como pilar. |
| Después | 6 | Foro, agenda de eventos ampliada, grupos, comentarios de perfil, ranking de participantes y premium. |
| Descartar | 5 | Gaming autónomo, video/voz, companion AI, geolocalización exacta y boosts artificiales. |

Estos números no suman un inventario disjunto: una fila como Baúl es simultáneamente oculta, desactivada, histórica, Supabase-backed y recuperable.

## G.3 Flags, gates y configuración efectiva

| Gate/configuración | Valor actual | Evidencia | Efecto de producto | Clasificación |
|---|---|---|---|---|
| `ENABLE_BAUL` | `false` | `src/config/featureFlags.js`, `BaulPage`, `BaulSection`, `tarjetaService` | La pantalla muestra pausa; el servicio evita lecturas/acciones de Baúl. El editor, actividad, matches y card detail quedan fuera del shell visible. | `DESACTIVADO_POR_FLAG`, `PARCIAL_RECUPERABLE` |
| `ENABLE_PRIVATE_TYPING` | `false` | `src/config/featureFlags.js`, `PrivateChatWindowV2` | El contrato de typing y su UI existen, pero no se publican. | `DESACTIVADO_POR_FLAG`, `SOPORTE_DEL_NUCLEO` |
| `VITE_ENABLE_SUPABASE` | `false` por defecto | `.env.example`, `src/config/supabase.js` | Supabase solo se activa con URL/key y provider Supabase; el default continúa en Firebase. | `LEGACY_FIREBASE`/puente de transición |
| `VITE_AUTH_PROVIDER` | Firebase por defecto | `.env.example`, `firebase.js`, `supabase.js` | No se puede interpretar cada rama Firebase como dead code: auth, FCM y varias ramas de dominio siguen dependiendo de este default. | `YA_EXISTE`, con deuda de convergencia |
| `isSupabaseOpinEnabled()` | `false` fijo | `src/config/supabase.js` | OPIN histórico permanece en Firestore; no existe bridge de identidad Supabase para publicarlo. | `LEGACY_FIREBASE`, `NO_APORTA` para una migración automática |
| Variables `VITE_USE_SUPABASE_AUTH`, `VITE_DATA_BACKEND`, `VITE_USE_SUPABASE_CHAT`, `VITE_USE_SUPABASE_OPIN`, `VITE_CHACTIVO_*` antiguas | sin consumidores efectivos | `.env.example` + búsqueda de referencias | Son ruido/deprecación, no flags de producto activos. | `NO_APORTA` |

La cercanía actual no usa GPS exacto. `NearbyUsersModal` es un placeholder de privacidad y `BaulSection` pasa `ubicacion = null`; el camino activo usa comuna/recencia cuando corresponde. No se debe reactivar el prototipo histórico con coordenadas sintéticas.

## G.4 Inventario de superficies ocultas o no alcanzables

| Capacidad/superficie | Evidencia actual | Estado y clasificación |
|---|---|---|
| Esencias | `EsenciasColumn`, `CreateEsenciaModal`, `EsenciaCard`, `esenciasService`, migración `202608270021_esencias.sql`; no hay montaje actual | `IMPLEMENTADO_PERO_OCULTO`, `BACKEND_SIN_UI`, `PARCIAL_RECUPERABLE`. Mensajes efímeros de 7 días, máximo 300 caracteres y hasta 15 activos. |
| Agenda de eventos de usuario | `EventoBanner`, `EventsCalendar`, `EventReminderPopup` existen; `EventsCalendar` solo aparece en `ChatLandingPage` comentado y el banner/reminder no tienen montaje actual | `IMPLEMENTADO_PERO_OCULTO`, `PARCIAL_RECUPERABLE`. El panel admin sí está montado. |
| Eventos programados | `scheduledEvents.js` conserva rotaciones virtuales para principal, gaming, +30 y Santiago | `DEAD_OR_UNREACHABLE` como UI actual; no se presentan como eventos publicados. |
| Foro/listado anónimo | `AnonymousForumPage` y `forumService` son funcionales, pero `/anonymous-forum` y `/foro-gay` redirigen; `/thread/:threadId` aún puede abrir detalle | `IMPLEMENTADO_PERO_OCULTO`, `LEGACY_FIREBASE`, `PARCIAL_RECUPERABLE`. |
| Chat states strip | `ChatStatesStrip.jsx` sin consumidor actual | `IMPLEMENTADO_PERO_OCULTO`, candidato de soporte del núcleo. |
| Sugerencia de match privado | `PrivateMatchSuggestionCard.jsx` sin montaje; el estado y suscripciones viven en servicios/chat | `BACKEND_SIN_UI`, `IMPLEMENTADO_PERO_OCULTO`. |
| Preferencias de intereses de notificación | `NotificationInterestsMenu.jsx` sin consumidor estático; hay menú general de notificaciones | `IMPLEMENTADO_PERO_OCULTO`, `BACKEND_SIN_UI`. |
| Ranking de participantes | `TopParticipantsSidebarCards.jsx` sin montaje de usuario; panel admin y RPC `get_top_20_active_users` sí existen | `BACKEND_SIN_UI`, `DESPUES`. |
| Baúl y sus piezas | `BaulPage`, `BaulSection`, editor, actividad, métricas, matches y reveal se alcanzan solo con el flag habilitado | `DESACTIVADO_POR_FLAG`, `PARCIAL_RECUPERABLE`. |
| Cercanía | `NearbyUsersModal` muestra pausa de privacidad; `LocationPermissionBanner` devuelve null | `IDEA_A_MEDIAS`, `DESACTIVADO_POR_FLAG` de seguridad; no es una capability vigente. |
| Companion/assistant | `CompanionWidget.jsx` sin consumidor | `DEAD_OR_UNREACHABLE`, `NO_APORTA` para el núcleo actual. |
| CTA/landing/premium antiguos | `LandingCaptureToast`, `PremiumCTA`, `PremiumLandingHero` y landings regionales tienen evidencia de componentes, pero no un camino completo actual | `UI_SIN_BACKEND` o `DEAD_OR_UNREACHABLE`; Premium informativo no equivale a checkout. |
| Gaming, video y voz | `/gaming`, `/chat/gaming` y `/video-chat-gay` redirigen; botón de voz está comentado/ComingSoon; no hay WebRTC o MediaRecorder funcional | `DEAD_OR_UNREACHABLE`, `IDEA_A_MEDIAS`, estratégico `DESCARTAR`. |

El parser de imports encontró candidatos estáticos sin consumidor, pero se corrigió manualmente por agregadores y lazy imports: `NotificationsPanel` sí llega por `NotificationBell`; `PrivateChatWindowV2` llega por `GlobalPrivateChatWindow`; las piezas de Baúl son alcanzables al activar el flag. Por eso la tabla no convierte automáticamente cada archivo no importado en “dead”.

## G.5 Reconstrucción forense de Personas, tarjetas y Baúl

La familia de tarjetas es una de las capacidades históricas más completas del repositorio. `tarjetaService.js` conserva el contrato Firestore `tarjetas/{uid}` con nombre/username, edad, sexo, rol, altura/peso/etnia, bio, buscando/intención y expiración, comuna, fotos thumb/full/segunda foto, presencia, última conexión, likes, visitas, impresiones, mensajes, actividad, flags pro/premium y métricas. `crearTarjetaAutomatica` se llama durante registro/auth; la presencia actualiza online/last seen, pero las lecturas y acciones de Baúl quedan cortadas por `ENABLE_BAUL`.

`BaulSection` y `TarjetaUsuario` incluyen descubrimiento reciente, editor de card, feed de actividad, métricas, likes, huellas con tope de 15 diarias, visitas, impresiones, matches, notas/mensajes y entrada a chat. El reveal selectivo de foto sensible **sí existe dentro de esta superficie oculta**: usa blur y una revelación de sesión en `sessionStorage`; no existe en la ruta pública actual ni un contrato remoto equivalente de revocación. Esto corrige la ausencia aparente del primer cierre sin cambiar el estado del producto visible.

La alternativa `supabaseBaulService` y las migraciones `202608270003_opin_baul_media.sql`, `202608270005_baul_rpc.sql`, `202608270026_baul_media_paths.sql`, `202608270030_baul_set_like.sql`, `202608270031_baul_match_reads.sql` y `202608270032`/`035` muestran una ruta server-authoritative para cards, likes, huellas, visitas, impresiones, notas, matches, media y lecturas. El estado remoto es `UNKNOWN_REMOTE_NOT_QUERIED`.

El commit `9f34a00d` (2025-10-17) introdujo un demo de usuarios cercanos estilo Grindr con personas, coordenadas de Santiago, radio máximo de 1000 m y acciones Zap/Heart/Flame. Ese material es evidencia histórica de intención, no usuarios reales ni una base segura para restauración. El código actual lo reemplazó por una pausa de privacidad. El commit `138e08d6` (2025-11-17) también contiene contadores sintéticos de salas que ya no deben presentarse como actividad real.

## G.6 Matriz de datos históricos y contratos

| Dominio | Colección/tabla/RPC | UI actual | Estado de datos | Clasificación |
|---|---|---|---|---|
| Baúl/cards | `baul_cards`, `baul_likes`, `baul_footprints`, `baul_visits`, `baul_impressions`, `baul_notes`, `baul_matches`, media y RPC Baúl | Pausada por flag | `SCHEMA_ONLY`, `UNKNOWN_REMOTE_NOT_QUERIED` | Recuperar ahora |
| Esencias | `esencias`, `esenciasService` | Sin montaje | `SCHEMA_ONLY` | Recuperar ahora |
| Eventos | `events`, `event_attendees`, `eventosService` | Admin activo; user banner/calendar ocultos | `SCHEMA_ONLY` | Soporte del núcleo / después |
| Foro | `forum_threads`, `forum_replies`, `forum_votes` | Detalle alcanzable; listado redirigido | `SCHEMA_ONLY` | Después |
| Recompensas/badges | `user_rewards`, RPC admin/active, `badgeService` | Inbox usuario y admin activos; entitlements parciales | `SCHEMA_ONLY` | Soporte del núcleo |
| Favoritos/contactos | `saved_profiles`, `contacts`, `profile_private_contacts`, `private_contact_shares` | Favoritos y compartir contacto en privado | `SCHEMA_ONLY` | Soporte del núcleo |
| Typing privado | `private_typing` y listeners | UI preparada pero flag off | `SCHEMA_ONLY` | Soporte del núcleo |
| Verificación | `user_verification`, `get_my_verification_status`, `set_my_verification` | Modal/admin activos | `SCHEMA_ONLY` | Soporte del núcleo |
| Moderación/reportes | `reports`, `moderation_actions`, `audit_events`, funciones de moderación | Flujos principales auditados en Anexo F | `SCHEMA_ONLY` | Soporte del núcleo |
| Notificaciones | `notifications`, RPCs de sistema, productores Baúl/eventos/rewards | Panel general activo; destinos Baúl no completos | `SCHEMA_ONLY` | Parcial recuperable |
| Analítica/límites | `analytics_events`, `daily_user_limits` y RPCs | Servicios/controles internos | `SCHEMA_ONLY` | Soporte interno; no feature de usuario |
| Ads destacados | `featured_ads`, click RPC | `FeaturedChannelsColumn` y admin activos | `SCHEMA_ONLY` | Ya existe |

La matriz no afirma que existan filas, usuarios, fotos o eventos publicados. Esa información requeriría acceso remoto autorizado y no forma parte de esta auditoría estática.

## G.7 Mapa de Firebase legacy

| Capacidad | Rama Firebase | Equivalente Supabase | Estado de recuperación |
|---|---|---|---|
| Tarjetas/Baúl | `tarjetaService` sobre `tarjetas/{uid}` | `supabaseBaulService` + RPC/RLS | Recuperable, pero gated y pendiente de decisión de privacidad/storage. |
| Foro | `forumService` Firestore | `202608270022_forum.sql` + servicio dual | Recuperable con route/UI y migración de contenido si se decide. |
| Comentarios de perfil | `socialService.sendProfileComment` | Supabase lanza `PROFILE_COMMENTS_PENDING_SUPABASE_SCHEMA` | Legacy Firebase; falta contrato Supabase. |
| Invitaciones a grupos privados | social/Firebase con `expiresAtMs` y estados | Supabase lanza `GROUP_INVITES_PENDING_SUPABASE_SCHEMA`; la migración actual es 1:1 | Legacy Firebase; parcial, no presentar como cross-provider completo. |
| Recompensas | rama Firebase y `rewardsService` dual | `user_rewards` + RPC admin/active | Parcial recuperable; entitlement Premium no está cerrado. |
| Eventos | rama Firebase y `eventosService` dual | `events`/`event_attendees` | Recuperable; la agenda user-facing no está montada. |
| Esencias | colección Firebase y servicio dual | `esencias` | Recuperable; falta ubicación en el shell. |
| Ads/ranking | ramas históricas Firebase | `featured_ads` para ads; ranking user-facing no equivalente completo | Ads ya existe; ranking queda backend-only. |

Firebase no es un bloque descartable: es el proveedor de auth por defecto, FCM depende de su configuración y varias capacidades siguen ofreciendo esa rama. “Legacy” aquí describe deuda de convergencia y dualidad, no una afirmación de que el servicio remoto haya sido borrado.

## G.8 Backend sin UI y servicios sin consumidores

Se encontraron nueve grupos de backend sin una superficie user-facing completa: Baúl/likes/matches cuando el flag está off; Esencias; typing privado; user events banner/calendar; destino específico de notificaciones Baúl; comentarios Supabase; invitaciones de grupos Supabase; ranking de participantes; y algunas preferencias/analytics. Sus migraciones y RPC están identificadas arriba, pero el estado de filas se mantiene en `SCHEMA_ONLY`.

Servicios o variantes sin consumidor vigente claro: `engagementBoostService.js` (API no-op; no hay boosts artificiales), `geolocationService.js` (GPS exacto deshabilitado), `spamDetectionService.js` (detector histórico sin consumidor actual visible), `vocService.js` (API no-op), y `photoUploadService.BACKUP.js`/`photoUploadService.OPTIMIZADO.js` (variantes backup). Se clasifican como `DEAD_OR_UNREACHABLE` o `NO_APORTA`, salvo que una decisión futura les asigne un contrato nuevo. No se deben activar por el mero hecho de existir.

## G.9 Evidencia de historial Git

| Commit/fecha aproximada | Descubrimiento | Verdad actual |
|---|---|---|
| `9f34a00d` — 2025-10-17 | Demo de cercanía con coordenadas y usuarios sintéticos | Reemplazado por pausa de privacidad; no restaurar datos simulados. |
| `138e08d6` — 2025-11-17 | Tarjetas/salas con contadores sintéticos | La actividad sintética fue retirada del shell actual. |
| `2b38ad7f` — 2025-10-09 | Invitación a tarjeta, acciones sociales y notificaciones | Quedan piezas sociales y ramas Firebase; no es un journey único completo. |
| `f55471c2` — 2025-12-28 | Foro nuevo, rutas y PWA splash | UI/servicio existen, rutas de listado hoy redirigen. |
| `0d62d394` — 2025 | Eventos planificados | Schema/admin existen; agenda de usuario no montada. |
| `e4af58c1` / `f9039beb` — 2025 | Recompensas y badges | Inbox/admin activos; entitlements aún parciales. |
| `83b575b2` — 2025 | Push notifications | PWA/FCM condicionales siguen activos. |
| `43f00d43`, `c4cfe38b`, `85571bdd`, `7d341022`, `9a745c16`, `da54ee56`, `50d69b34` — 2026 | Evolución de Baúl/cards | La capacidad existe en código, pero está pausada por flag. |
| `be82befa` / `77b26eef` — 2026-08-27 | Preparación y auditoría de Baúl/private chat | Se conserva la decisión de pausa segura. |
| `d81512b4` / `d22c542b` / `487cd768` | Retiro de landings, OPIN público y eliminación de AI/bots intrusivos | El shell actual prioriza chat, OPIN, seguridad y moderación. |

## G.10 Ideas a medias y TODOs de producto

| Idea/pendiente | Evidencia | Decisión preliminar |
|---|---|---|
| Premium | Página informativa, CTA/hero antiguos, sin checkout ni entitlement operativo | `UI_SIN_BACKEND`, `DESPUES`. |
| Voz/video | Botón comentado/ComingSoon y redirecciones; no WebRTC/MediaRecorder | `IDEA_A_MEDIAS`, `DESCARTAR` para el núcleo actual. |
| Gaming autónomo | Rutas que redirigen y eventos programados históricos | `DEAD_OR_UNREACHABLE`, `DESCARTAR`. |
| Cercanía/GPS | Placeholder de privacidad, no permission/read/write GPS | `IDEA_A_MEDIAS`, `DESPUES` solo con contrato de aproximación y consentimiento. |
| Companion/AI | Componente sin consumidor y antecedentes de retiro de bots | `DEAD_OR_UNREACHABLE`, `DESCARTAR`. |
| Reveal selectivo | Blur/reveal de sesión en TarjetaUsuario; falta política de revocación y deep-link público | `PARCIAL_RECUPERABLE`, condicionado a Baúl y seguridad. |
| Comentarios de perfil | Firebase funciona; Supabase lanza error de schema pendiente | `LEGACY_FIREBASE`, `DESPUES` o soporte opcional. |
| Grupos/invites | Firebase con expiración; Supabase pendiente | `PARCIAL_RECUPERABLE`, `DESPUES`. |
| Eventos user-facing | Admin/schema completos; banner/calendar sin montaje y modal dice “No hay eventos publicados” | `PARCIAL_RECUPERABLE`, solo publicar con agenda real. |

## G.11 Filtro de valor del producto (0–5)

Escala: 0 = no aporta al núcleo; 5 = impacto directo y repetible. Las columnas son señales de decisión, no métricas de uso remoto.

| Capacidad | Chat/conexión | Descubrimiento | Retorno | Seguridad/confianza | Reuso Magic Patterns | Coste/riesgo | Bucket |
|---|---:|---:|---:|---:|---:|---:|---|
| Baúl/card + matches | 5 | 5 | 5 | 3 | 5 | 3 | Recuperar ahora |
| Esencias | 4 | 4 | 4 | 3 | 4 | 2 | Recuperar ahora |
| Eventos reales | 4 | 3 | 4 | 3 | 4 | 3 | Soporte / después |
| Favoritos/saved profiles | 4 | 3 | 4 | 4 | 4 | 2 | Soporte del núcleo |
| Contacto seguro con expiry | 5 | 1 | 3 | 5 | 4 | 3 | Soporte del núcleo |
| Verificación | 3 | 2 | 3 | 5 | 3 | 3 | Soporte del núcleo |
| Recompensas/badges | 3 | 2 | 4 | 3 | 3 | 3 | Soporte del núcleo |
| PWA/push | 4 | 1 | 5 | 4 | 3 | 2 | Soporte del núcleo |
| Foro async | 3 | 3 | 3 | 3 | 3 | 3 | Después |
| Comentarios/grupos | 3 | 2 | 3 | 2 | 2 | 4 | Después |
| Ranking participantes | 2 | 2 | 3 | 2 | 2 | 4 | Después |
| Premium checkout | 2 | 1 | 2 | 1 | 2 | 4 | Después |
| Nearby/GPS exacto | 3 | 4 | 3 | 0 | 2 | 5 | Después/condicionado |
| Gaming autónomo | 1 | 2 | 2 | 1 | 1 | 5 | Descartar |
| Video/voz | 2 | 2 | 2 | 1 | 1 | 5 | Descartar |
| Companion AI/boosts | 1 | 1 | 2 | 1 | 1 | 5 | Descartar |

Ninguna fila supera la prueba de tercer pilar: no hay evidencia actual de un journey completo, seguro, recurrente y diferenciado que pueda sostenerse junto a chat + OPIN sin decisiones adicionales.

## G.12 Impacto en Magic Patterns

Si el propietario autoriza recuperación, el alcance visual mínimo sería:

1. **Baúl:** rail/grid de descubrimiento, detalle de card, editor propio, actividad/métricas, matches y entry point de chat; responsive para móvil y desktop.
2. **Esencias:** rail/lista efímera y modal de creación/expiración; no requiere un backend nuevo, sí una ubicación visible y estados vacíos honestos.
3. **Eventos:** banner/calendar, detalle y reminder; solo con eventos publicados reales y deep link definido.
4. **Foro:** listado, crear hilo, detalle/respuestas; mantenerlo como después hasta resolver moderation/route y proveedor.
5. **Preferencias/privacidad:** sheet de intereses de notificación y, si se decide cercanía, consentimiento aproximado por comuna sin GPS exacto.

No se necesitan nuevas pantallas para hacer visibles las capacidades ya activas de contacto seguro, rewards inbox, verificación, moderación, PWA/push o ads destacados; requieren completar estados, deep links y contratos, no inventar superficies.

## G.13 Cruce con CHAT2-01 y correcciones

El Anexo F documenta 44 pantallas, 36 journeys, 149 filas históricas de capacidad y las decisiones de cuenta, bloqueo, reports, invitaciones, media, notificaciones y móvil. Este Anexo G añade lo que el mapa visible no podía demostrar por sí solo:

- Baúl no es una idea vacía: tiene UI, servicios, migraciones, RPC, media y reveal de sesión, pero el flag lo mantiene fuera del producto visible.
- Esencias y el user-facing de eventos son implementaciones reales sin montaje actual; no deben contarse como “no existen” ni como features públicas.
- El foro tiene backend/UI histórico y solo el detalle permanece alcanzable; su listado no está activo.
- La demo de nearby con coordenadas y personas sintéticas es histórica y no es evidencia de usuarios reales.
- El reveal selectivo sí fue localizado dentro de TarjetaUsuario/Baúl; la corrección no cambia el cierre de CHAT2-01 porque esa ruta sigue oculta y carece de contrato público de revocación.
- Gaming, video, voz, premium checkout y companion AI no alcanzan el estándar de capability actual.
- Las notificaciones producidas por Baúl (`baul_like`, `baul_match`, `baul_footprint`, `baul_visit`, `baul_note`) tienen productores/RPC, pero el panel no ofrece todavía un destino específico completo.

## G.14 Cierre de integridad

No se modificó producto ni backend para producir este anexo. Las pruebas y hashes consignados en los Anexos F y anteriores siguen siendo la evidencia de la línea base; esta ampliación solo agrega documentación. Los archivos auxiliares de probes no se convierten en fuente de verdad y ningún resultado remoto se inventa.

La conclusión para el producto total es: **chat, OPIN, seguridad/moderación, notificaciones/PWA y varias capacidades privadas ya forman el núcleo actual; Baúl y Esencias son las dos recuperaciones con mayor valor y evidencia técnica; eventos, rewards, favoritos y verificación sostienen el núcleo; foro, grupos, comentarios, ranking y premium esperan decisiones; gaming, video/voz, GPS exacto, companion y boosts se descartan por ahora.**

**Veredicto CHAT2-02:** `CHAT2_02_HIDDEN_FEATURES_AUDIT_PASS` — inventario forense completo con límites remotos explícitos y anexado al único Markdown maestro.

# Anexo H — Paquete final de decisión de arquitectura de producto (CHAT2-03)

## H.1 Propósito, herencia y estado

Este anexo responde a `CHATACTIVO_CHAT2_03_FINAL_PRODUCT_ARCHITECTURE_DECISION_PACK`. Convierte la verdad técnica de CHAT2-01 y CHAT2-02 en una propuesta de arquitectura que el propietario puede aprobar antes de cerrar la especificación de Magic Patterns. No implementa UI, backend, esquema, migraciones ni integraciones remotas; tampoco crea un prompt final para Magic Patterns ni lo envía.

| Herencia | Estado utilizado |
|---|---|
| CHAT2-01 | `CHAT2_01_PRODUCT_DECISIONS_REQUIRED`; 44 pantallas, 36 journeys, 0 incógnitas P0 sin clasificar, 12 decisiones de propietario |
| CHAT2-02 | `CHAT2_02_HIDDEN_FEATURES_AUDIT_PASS`; 10 ocultas, 11 recuperables parciales, 9 backends sin UI, 8 ramas Firebase legacy, 0 candidatos de tercer pilar |
| Integridad de este paquete | cambios de producto 0, cambios backend 0, cambios schema 0, escrituras remotas 0, migraciones aplicadas 0, commits 0, pushes 0, deploys 0 |

## H.2 Arquitectura recomendada para Chatactivo 2

La tesis recomendada es: **Chatactivo es el producto social para descubrir qué está pasando ahora y encontrar con quién vale la pena hablar ahora.** El loop central queda:

`DESCUBRIR → PINS/OPIN/ESENCIAS → INTERÉS → PERSONA/PERFIL → CHAT → CONEXIÓN → NOTIFICACIÓN → REGRESO`.

### Dos pilares y una capa de descubrimiento

| Nivel | Decisión | Qué incluye | Qué no incluye |
|---|---|---|---|
| Pilar 1: **Pins** | OPIN es la superficie pública de intención; Esencias es un subtipo efímero y ligero | feed, crear intención, reacciones, comentarios, estados, Esencias con expiración | no convertir cada microinteracción en una red separada |
| Pilar 2: **Chat** | Chat es la acción principal y el lugar de conexión | salas públicas, privado, typing cuando se habilite, media, receipts, compartir contacto seguro | no esconder el inbox detrás de una ruta legacy |
| Capa: **Personas** | Baúl se renombra/reencuadra como discovery de personas que alimenta Pins y Chat | cards, recencia/presencia, comuna aproximada, likes, favoritos, matches y entrada a privado | no se presenta como tercer pilar autónomo |
| Orquestador: **Ahora/Home** | Home reúne señales verificadas de Pins, Personas, salas y notificaciones | resumen accionable y rail de descubrimiento | no inventa contadores ni actividad para llenar el vacío |

No se recomienda un tercer pilar. Baúl resuelve descubrimiento y Esencias resuelve expresión efímera dentro de Pins; ninguno tiene hoy un need recurrente claramente distinto que Pins + Chat + Personas no cubran.

### Navegación primaria propuesta

**Desktop:** `Ahora` · `Pins` · `Chat` · `Personas` · `Mi perfil`. La campana de notificaciones queda global en el header; seguridad, ajustes y ayuda viven en el menú de perfil. El inbox privado se abre desde Chat y desde la campana, con deep link estable.

**Mobile:** cinco destinos persistentes: `Chat` · `Pins` · `Personas` · `Inbox` · `Perfil`. `Ahora` puede ser la vista inicial de Chat/Home y no necesita un sexto tab. Notificaciones se muestran en header/badge y también deben abrir desde Inbox cuando el evento sea conversacional.

**Relación de superficies:** Ahora muestra “qué ocurre”; Pins muestra intención; Personas ofrece a quién conocer; Perfil concentra identidad y controles; Chat convierte interés en conversación; Notificación trae de vuelta a la acción exacta. Las rutas legacy redirigen sin aparecer en la navegación primaria.

## H.3 Decisión de Baúl: **Personas/Descubrir como capa de discovery**

### Opciones evaluadas

| Opción | Ventaja | Riesgo |
|---|---|---|
| Recuperar Baúl como está | reutiliza mucho código | conserva lenguaje ambiguo, métricas internas, legado Firebase y expectativa de “juego” de likes |
| Renombrar/reencuadrar como Personas/Descubrir | hace explícito que alimenta Pins y Chat; permite una UX segura y actual | exige migrar copy, rutas, flags y algunos contratos |
| Embebido solo en Home | reduce navegación | dificulta volver a descubrir personas y oculta una capacidad de alto valor |
| Embebido dentro de Chat | acorta el salto a conversación | mezcla discovery con lectura/escritura de mensajes y empeora el foco |
| Tab separada “Baúl” | visible | perpetúa el concepto legacy y sugiere un tercer pilar |
| Merge parcial con perfiles | evita duplicar datos | puede eliminar el browsing recurrente y convertir discovery en una acción profunda |

**Recomendación:** opción **renombrar/reencuadrar como Personas/Descubrir**, con tab propia en desktop/mobile y un rail resumido en Ahora. El detalle de una persona reutiliza `ProfileView`/`TarjetaUsuario`; la card es una entrada de discovery, no un perfil paralelo.

### Se conserva al recuperar

- Card, foto y segunda foto solo con permisos y estados de privacidad explícitos.
- Presencia/recencia real; `online` debe distinguirse de “visto recientemente”.
- Comuna aproximada si el usuario la publica; nunca coordenadas exactas por defecto.
- Like, favorito, match y entrada directa a conversación privada.
- Visitas/huellas solo si el propietario decide que son visibles, limitadas y revocables.
- Editor propio, bloqueo, reporte, ocultar card y control de visibilidad.

### Desaparece o queda solo interno

- Impresiones crudas, contadores de engagement y métricas que incentiven mirar números.
- Cualquier contador sintético de sala, “usuarios cerca” fabricados o boosts artificiales.
- Coordenadas GPS exactas, radio tipo 1000 m y usuarios demo del commit `9f34a00d`.
- Lenguaje de “tarjeta diaria” si hace creer que la disponibilidad es artificialmente limitada.
- Campos de peso/etnia y cualquier atributo que no tenga utilidad clara, consentimiento y política de exposición.

### Controles de privacidad mínimos

Visibilidad de card y fotos, ciudad/comuna aproximada opcional, ocultar presencia, incognito/pausa, bloqueo y reporte desde cada card, eliminación de fotos, expiración de enlaces privados y revocación de reveal. Las visitas/huellas requieren opt-in del propietario y un límite de frecuencia; nunca deben anunciar ubicación exacta.

## H.4 Decisión de Esencias: **subtipo efímero de Pins con rail en Ahora**

### Opciones evaluadas

| Opción | Evaluación |
|---|---|
| Superficie independiente | aporta visibilidad, pero duplica feed, moderación y navegación; no recomendada |
| Subtipo de Pin | conserva la semántica de expresión y separa intención durable de señal ligera; recomendada |
| Status temporal dentro de Perfil/Card | simple, pero reduce descubrimiento y retorno desde Home |
| Rail de Home | excelente entry point, pero debe apuntar al modelo de Pins para no crear una segunda base de contenido |

**Recomendación:** Esencias es un **subtipo de Pin efímero**, visible en un rail de Ahora y en Pins con filtro “Efímeras”. Mantiene expiración de 7 días, límite de 300 caracteres y máximo de 15 activas como base técnica, pero esos límites quedan sujetos a moderación y a una decisión final de producto. No obtiene tab propia ni feed completamente separado.

**Diferencia frente a OPIN:** OPIN comunica una intención o conversación que puede permanecer y recibir comentarios; Esencia comunica “esto estoy viviendo ahora” con baja fricción, baja duración y una acción primaria de reacción/chat. Si el contenido necesita historia, comentario largo o persistencia, se convierte en OPIN o se descarta.

## H.5 Buckets finales de features ocultas y latentes

Cada capacidad significativa aparece una sola vez en el bucket estratégico recomendado. Las etiquetas técnicas de CHAT2-02 pueden coexistir, pero esta tabla fija la decisión de producto.

| Capacidad | Bucket único | Decisión de producto |
|---|---|---|
| OPIN/Pins | `CORE` | Pilar de expresión pública y entrada a conversación. |
| Chat público y privado | `CORE` | Acción central y destino de conexión. |
| Baúl/Personas | `DISCOVERY_SUPPORT` | Discovery que alimenta Pins, perfiles y Chat; no tercer pilar. |
| Esencias | `CORE` | Subtipo efímero de Pins, rail en Ahora. |
| Private typing | `CORE` | Completa la sensación de conversación; activar solo con contrato de presencia y mobile definido. |
| Private match suggestion | `DISCOVERY_SUPPORT` | Sugerencia contextual de a quién hablar; no ranking. |
| Events | `RETENTION_SUPPORT` | Regreso y conversación situada; mostrar solo agenda real. |
| Forum | `LATER` | Async útil, pero no necesario para el loop actual. |
| Notification interests | `RETENTION_SUPPORT` | Controla qué trae al usuario de vuelta. |
| Ranking de participantes | `LATER` | Riesgo de gamificación y comparación; admin puede conservar métricas internas. |
| Favoritos/saved profiles | `DISCOVERY_SUPPORT` | Memoria de personas y retorno a conversaciones. |
| Safe contact sharing | `SAFETY_SUPPORT` | Conexión fuera del chat con expiry, consentimiento y revocación. |
| Verification | `SAFETY_SUPPORT` | Señal de confianza; no debe bloquear el acceso básico al chat. |
| Rewards/badges | `RETENTION_SUPPORT` | Incentivo ligero para conductas reales; sin comprar confianza. |
| PWA/push | `RETENTION_SUPPORT` | Vuelve a conversaciones y Pins accionables. |
| Profile comments | `LATER` | Duplican señales sociales y tienen provider gap. |
| Private groups | `LATER` | Requieren contrato Supabase, moderación y lifecycle propio. |
| Premium | `LATER` | No hay entitlement/checkout cerrado; no entra al prototipo núcleo. |
| Nearby/GPS | `LATER` | Solo aproximación voluntaria y segura; nunca GPS exacto como shortcut de discovery. |
| Gaming | `DISCARD` | No hay producto funcional ni necesidad distinta probada. |
| Voice/video | `DISCARD` | Coste, moderación y privacidad desproporcionados para el loop actual. |
| Companion AI | `DISCARD` | Historial de retiro de bots y bajo aporte frente a conversación real. |

## H.6 Las 12 decisiones de propietario

Las recomendaciones son una propuesta para aprobación; no sustituyen la decisión del propietario. La consecuencia de Magic Patterns indica qué estados deben dibujarse; la consecuencia backend indica qué contrato debe existir antes de construir.

| # | Decisión | Opción A | Opción B | Opción C | Recomendada | Razón | Consecuencia Magic Patterns | Consecuencia backend |
|---:|---|---|---|---|---|---|---|---|
| 1 | Eliminación de cuenta | Borrado inmediato de identidad y datos | Anonimización permanente | Gracia de 30 días y luego borrado/anónimo según retención | **C** | Protege contra arrepentimiento y permite cerrar identidad sin conservar un perfil activo indefinidamente. | Pantalla de advertencia, reauth, cuenta pendiente, cancelar gracia, confirmación final y estado post-borrado. | Job/estado de gracia, borrado de `auth.users`, cascadas/anónimo, Storage cleanup y auditoría. |
| 2 | Datos al eliminar | Borrar todo salvo registros legales | Anonimizar contenido público; borrar privados, favoritos y media personal; conservar reportes/tickets anonimizados | Borrado total incluyendo moderación | **B** | Preserva seguridad y obligaciones de moderación sin mantener identidad ni contenido privado. | Resumen por categoría: OPIN, comentarios, mensajes, favoritos, bloqueos, reportes, tickets, Baúl y media. | Matriz de retención, `deleted_at`/anonymized actor, Storage deletion y políticas por tabla. |
| 3 | Usuarios bloqueados | Lista solo en ajustes | Acción contextual sin lista | Lista en Ajustes > Seguridad + acceso contextual | **C** | Permite recuperar control sin llenar perfiles de controles complejos. | Pantalla de lista, empty state, unblock confirm y retorno al perfil restaurado. | Query/RLS de bloqueos, orden, paginación y efectos al desbloquear. |
| 4 | Alcance del bloqueo | Solo impide acciones nuevas | Oculta todo y borra historial visible | Híbrido: oculta discovery/presencia/notificaciones y bloquea nuevas acciones; conserva hilo solo si se decide lectura | **C** | Reduce contacto no deseado sin destruir evidencia o contexto automáticamente. | Estado bloqueado consistente en Perfil, Personas, Pins, Chat, Inbox y notificaciones. | Predicados centrales `isBlockedBetween`, filtros de feed/presencia y política de conversaciones existentes. |
| 5 | Alcance de reportes | Usuario y mensaje público | Todos los targets sin evidencia | Todos los targets con evidencia contextual, dedupe y estado al reportante | **C** | La seguridad debe cubrir OPIN, comentario, foto y media sin crear spam de reportes. | Report wizard contextual, selección de target, adjunto opcional, duplicado y seguimiento. | Normalización de target, `private_message_id`, evidencia segura, dedupe por ventana y auditoría. |
| 6 | Reporte de privado | Solo participante | Mensaje específico | Ambos: participante o mensaje específico | **C** | Permite sancionar conducta sin perder el contexto del mensaje. | Acción “Reportar persona” y menú por mensaje con confirmación de contexto. | RLS para actor, mensaje y conversación; snapshot de evidencia y acceso admin limitado. |
| 7 | Lifecycle de solicitud privada | Sin expiración ni cancelación | Expira en 7 días, emisor puede cancelar y puede reenviar tras rechazo | Expira en 72 h con límites más estrictos | **B** | Da cierre entendible sin castigar una oportunidad social razonable. | Estados sent/received/pending/expired/cancelled/rejected y CTA reenviar solo cuando corresponda. | `expires_at`, `cancelled_at`, índices de pending, job/consulta de expiración y reglas de reenvío. |
| 8 | Solicitud pendiente ante bloqueo/borrado/conversación | Se invalida siempre | Se conserva hasta decisión del receptor | Bloqueo cancela; borrado anonimiza/invalida; conversación existente se conserva en solo lectura | **C** | Evita contacto pendiente no deseado y conserva contexto legítimo. | Mensaje de solicitud cancelada/bloqueada, conversación solo lectura y estado de cuenta eliminada. | Transiciones atómicas pending→cancelled/invalid, FKs, guardas y política de lectura histórica. |
| 9 | Contrato de upload | Mantener contratos por superficie | Contrato único: MIME permitido, 10 MB original, compresión ~140 KB/960 px, progreso, retry, cancel, delete y cleanup | Contrato único más un pipeline de moderación previo | **B** | Reduce divergencia y permite diseñar estados una sola vez; moderación puede añadirse después. | Picker, validación, compresión, progreso, cancelar, retry, visor, borrado y “no disponible”. | Helper compartido, límites server-side, signed URLs cortas, objetos huérfanos y política de Storage. |
| 10 | Navegación de notificaciones | Toda notificación accionable tiene deep link | Se aceptan notificaciones informativas sin destino | Híbrido: deep link obligatorio para acciones; informativas llevan a detalle/centro | **C** | Evita badges sin salida y no fuerza deep links artificiales para avisos. | Registry de tipos, destino stale, fallback informativo, read/delete y retorno. | Esquema de payload tipado, validación de rutas, `entity_id`, permisos y migración de destinos viejos. |
| 11 | Entradas móviles | Chat, Pins, Personas, Inbox, Perfil | Cuatro tabs y inbox dentro de Chat | Cinco tabs + notificaciones en header/badge | **C** | Hace visibles las acciones frecuentes sin sacrificar espacio de seguridad/perfil. | Bottom nav persistente, badges de Inbox/Pins, sheets de acciones y deep links. | No requiere tabla nueva; sí contratos de routing, unread y session restore. |
| 12 | Handoff Magic Patterns | Entregar ya con anotaciones | Esperar todas las decisiones y entregar especificación final | Prototipo exploratorio separado de especificación aprobada | **B** | El objetivo es diseñar con verdad actual y no fijar supuestos irreversibles en el prototipo final. | Primer scope de pantallas puede avanzar como candidato; handoff final queda bloqueado por checklist. | No cambia backend ahora; después de aprobar, se convierten decisiones en migrations/RPC/UI contracts. |

## H.7 Decisión de selective photo reveal

### Opciones

1. **No usarlo:** elimina una superficie de riesgo y simplifica el producto.
2. **Reveal solo de sesión:** mantiene el comportamiento actual de `sessionStorage`, pero no da control al propietario.
3. **Reveal basado en reciprocidad:** ambos usuarios deben aceptar; mejora confianza, pero introduce una máquina social adicional.
4. **Reveal explícito controlado por el propietario con revocación:** el dueño decide quién puede ver el original, por cuánto tiempo y puede revocar.

**Recomendación:** opción **4**, solo dentro de Personas/Chat privado y después de cerrar el contrato de privacidad. El blur actual se puede conservar como estado visual, pero no se debe presentar `sessionStorage` como permiso de seguridad.

Contrato mínimo: owner opt-in por foto, request/accept si aplica, permiso por conversación o usuario, revocación visible, URLs privadas firmadas de TTL corto, original fuera de buckets públicos, placeholder inmediato al revocar y registro de auditoría. Como una URL ya emitida puede sobrevivir hasta su expiración, el TTL debe ser corto y el visor debe validar permiso antes de cada renovación. Nunca debe haber exposición permanente solo porque la UI ya fue revelada.

## H.8 Loop de retención recomendado

1. **Entrada hoy:** el usuario abre Ahora/Chat y ve solo señales verificadas: Pins recientes, Esencias activas, personas disponibles por recencia real, salas y respuestas pendientes.
2. **Descubrimiento:** explora un Pin, un rail de Esencias o una card de Personas; el contenido muestra edad/rol/comuna únicamente según visibilidad publicada.
3. **Interacción:** reacciona, guarda, visita el perfil, envía interés o entra al chat; el primer CTA siempre es humano y explícito.
4. **Conversación:** pasa a sala pública o solicita privado; typing, media, receipts y contacto seguro completan el puente.
5. **Conexión:** se acepta la solicitud, se mantiene una conversación o se comparte contacto con consentimiento/expiry; match no debe ser una caja negra.
6. **Regreso mañana:** una respuesta, reacción, Pin relevante, Esencia nueva, evento real o recordatorio elegido trae al usuario a una acción concreta.

Reglas de integridad: no fake online counts, no synthetic activity, no fake people, no coordenadas inventadas, no artificial engagement boosts. Si no hay actividad real, la UI debe mostrar vacío, pausa o “no hay publicaciones” con honestidad.

## H.9 Pre-scope candidato para Magic Patterns

Esto es un alcance candidato, no el prompt final ni una orden de implementación.

### Pantallas que definitivamente pertenecen

- Auth/guest, edad/normas, session pending y recuperación cuando se apruebe.
- Ahora/Home con rail de Pins, Esencias, Personas, salas y notificaciones reales.
- Pins: feed, crear OPIN, crear Esencia, comentarios/reacciones y estados paused/closed/deleted.
- Chat público: shell, input/media, presencia, moderation states, offline/reconnect.
- Inbox/chat privado: requests, sent/received/accepted/rejected/expired, mensajes, receipts, typing, media y contact sharing.
- Personas: rail/grid, card detail, perfil público, favorito, interés, block/report y entry a privado.
- Perfil propio, ajustes/seguridad, notificaciones, PWA/offline y centro de reportes.

### Pantallas que dependen de decisión de propietario

- Delete account y grace period.
- Lista de bloqueados/unblock y consecuencias del bloqueo.
- Report wizard completo, evidencia y estado del caso.
- Selective reveal con revoke.
- Eventos/calendar/reminders.
- Foro, comentarios de perfil, grupos y premium.
- Nearby aproximado solo si se aprueba el contrato de privacidad.

### Estados obligatorios

Loading/skeleton, vacío honesto, error, retry, permiso denegado, usuario eliminado, contenido borrado/moderado, bloqueado, solicitud pendiente/expirada/cancelada, offline/reconnecting, upload progress/cancel/retry, notificación stale, deep link inválido, guest gate y cuenta en grace period.

### Comportamiento responsive

Desktop usa navegación primaria y rail lateral para Personas/Esencias; mobile usa los cinco tabs y sheets de acción. El mismo contrato de datos, unread, permisos y estados debe gobernar ambos; no se acepta paridad solo visual. Chat e Inbox conservan acceso desde todas las superficies de interés.

### Features ocultas que se pueden recuperar en el candidato

Baúl reencuadrado como Personas, Esencias como subtipo de Pins, typing privado después de aprobar, sugerencia de match privado, preferencias de notificación y eventos solo si existe agenda. Forum/ranking/groups/premium no entran al primer scope; gaming, voz/video, nearby exacto y companion quedan fuera.

## H.10 Checklist de aprobación del propietario

Antes de producir la especificación final de Magic Patterns, el propietario debe aprobar explícitamente:

- [ ] Arquitectura de dos pilares: Pins + Chat.
- [ ] Personas/Descubrir como capa de discovery, no tercer pilar.
- [ ] Rol de Esencias como subtipo efímero de Pins.
- [ ] Las 12 decisiones de H.6.
- [ ] Contrato de selective reveal o decisión de no usarlo.
- [ ] Buckets `CORE`, `DISCOVERY_SUPPORT`, `SAFETY_SUPPORT`, `RETENTION_SUPPORT`, `LATER` y `DISCARD`.
- [ ] Features de `LATER` y `DISCARD` sin retorno accidental por código histórico.
- [ ] Estados y entry points móviles/desktop del pre-scope.
- [ ] Criterio de no synthetic users, no fake counts, no boosts y no GPS exacto.

**Estado final:** `OWNER_APPROVAL_REQUIRED`.

Este paquete queda anexado al único Markdown maestro. La siguiente acción válida es obtener la aprobación de arquitectura y decisiones; después se puede redactar la especificación final de Magic Patterns. No se implementa nada en este paso.
<!-- END_ARCHIVED_SOURCE_02 -->


---

<a id="fuente-03"></a>

# Anexo 03 — Informe de capa de integración

> **Límite de esta copia:** CONTRATO INICIAL: la frase host pendiente quedó superada por el kit posterior; conserva resultados de su fase.
> SHA256 origen: `b857513c4bfe4903ca4d7fe4d3f8a4022861eec7e7e7fc87638dfe2d97e8cdb2`.

<!-- BEGIN_ARCHIVED_SOURCE_03 -->
# Informe de capa de integración CHAT2

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Resultado de la capa: contratos A01–A19 clasificados, 20 view models puros, callbacks con resultado explícito, capabilities por acción y controlador de lecturas. Funciones sin contrato fiable permanecen bloqueadas incluso con dependencias inyectadas. Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

## Archivos nuevos

- src/contracts/chat2/result.js: Result, errores seguros, validaciones y confirmaciones explícitas.
- src/contracts/chat2/catalog.js: clasificación de los 19 adapters y 101 callbacks con capability/entrada/sesión/confirmación/bloqueo.
- src/adapters/chat2/ports.js e index.js: factoría con bindings existentes, actor canónico, proyecciones, rechazo de acciones no soportadas, dispose y manejo opaco de avatar.
- src/viewmodels/chat2/models.js: 20 formas públicas sin claves privadas de backend.
- src/controllers/chat2/resources.js: estado async de lectura con ámbito de sesión, retry real, deduplicación de pending y descarte al desmontar/cambiar sesión.
- tests/chat2/contracts/{fixtures,models.test,ports.test,resources.test,architecture.test}.js: datos sólo de pruebas y verificaciones del contrato.
- Los siete CHAT2_*.md solicitados: estado, puertos, modelos, capabilities, pantallas/callbacks, bloqueos e informe final.

## Validación local

Runner: Node v24.21.0, node:test, sin instalación ni cambios de package/lock/config. Comando reproducible:

```powershell
node --test tests/chat2/contracts/*.test.js
```

Ejecución completada: **146/146 pruebas PASS, 0 fallos**, exit 0. Evidencia TAP externa: %TEMP%/chat2-contract-layer-tests.tap. Cubren formas estables/ausencias, privacidad de proyecciones, conservación rawStatus, receipts sin timers, sesión/hidratación/actor/privilegios, false/error/resultado ausente, callback pendiente duplicado, respuestas antiguas tras cambio de sesión/dispose, media real confirmada y handle propietario, tipos de reporte, separación Baúl/favorito/Persona, instalación nativa y todos los callbacks bloqueados sin invocar dependencias. A13 y A19 READY tienen casos positivos y fallos. Verificaciones estáticas comprueban import boundaries, ausencia de SDK/queries/selección/timers/UI y presencia de métodos/entregables.

No se ejecutaron app/build/browser/e2e ni tests de CH-01; los dobles prueban el adapter, no la infraestructura de origen. No se hicieron consultas remotas, migraciones, instalaciones, commits, push o deploy.

## Integridad y alcance

HEAD observado: 4634076a547962c3584cf1a09f1ac8c967cacffd. El working tree ya tenía numerosos cambios y archivos sin seguimiento; no pertenecen a esta entrega. Antes de escribir se capturaron hashes de 469 archivos existentes en src, supabase, scripts/ch01*, CH01*, tests y manifests/config relevantes. La primera comparación conservó 469/469. En el cierre, a las 01:18 UTC, se observaron **465 conservados y cuatro cambios concurrentes** ajenos a las escrituras de CHAT2:

- scripts/ch01-a52-step2-run.mjs
- CH01_A52_POST_STEP2_MANIFEST.json
- CH01_A52_ROLLBACK_PREVIEW.sql
- CH01_A52_STEP2_PREFLIGHT_RESULTS.json

Se releyó su procedencia sin ejecutarlos ni modificarlos. El harness ahora usa captureWithPhase('a52_migrated','post_step2'); el helper conecta PostgreSQL a 127.0.0.1. El POST ya declara capturePhase=post_step2 y capturedAt=2026-10-19T22:16:32.441834-03:00. La corrección de metadatos corresponde a un ensayo local, no certificación remota. El JSON de resultados concurrente informa checks 18/18, injection 7/7 y diff 32 forward-fix / 0 unexpected; son resultados del otro frente, no tests ejecutados por CHAT2. Los bloqueos B01–B04 siguen pendientes y los puertos afectados permanecen inhabilitados.

No hubo drift en servicios, providers, código de producto, configuración o tests preexistentes de la captura. Snapshot externo: %TEMP%/chat2-contract-layer-baseline.json. No se utilizó HEAD como sustituto del baseline completo ni se restauraron los cambios concurrentes.

Sólo se escribió código nuevo en los cinco scopes autorizados y los siete informes explícitamente solicitados en raíz. Los archivos existentes no se sustituyeron. No hubo reset/clean/stash/checkout/revert ni intervención de servicios, providers, routing, configuración, UI o CH-01. No se generó frontend Magic/Lovable ni nuevo backend, store de producto, SDK, registry, heartbeat o persistencia local de negocio.

## Handoff y límite práctico

Lovable tiene formas, callbacks, flags y estados documentados para construir presentación. Ingeniería aún debe montar la composición en el host existente (prohibido modificarlo en este encargo), aportar los bridges tema/PWA y resolver los contratos bloqueados con CH-01/producto. Una capability local true depende del binding y la sesión; no es certificación de producción. El informe histórico PARTIAL no cambia a READY del producto completo.

Gates exclusivos de esta capa, tras las pruebas y comprobación de integridad indicadas:

```text
CHAT2_INTEGRATION_CONTRACT_LAYER_PASS
LOVABLE_TECHNICAL_HANDOFF_PREPARED
```

No se emite CH-01 PASS, RLS certification, Step2 remoto completo ni READY_FOR_CONTROLLED_LOVABLE_FRONTEND_BUILD. Los bloqueos siguen documentados en CHAT2_BLOCKED_FUNCTIONS.md.
<!-- END_ARCHIVED_SOURCE_03 -->


---

<a id="fuente-04"></a>

# Anexo 04 — Estado de implementación A01–A19

> **Límite de esta copia:** CATÁLOGO DE CONTRATO: distinguir estado abstracto de adapter y disponibilidad del host real.
> SHA256 origen: `ccf2e72e1a35fc533375c05e314d6b8f5e13ddabfc911d95fdd231128140f1f6`.

<!-- BEGIN_ARCHIVED_SOURCE_04 -->
# Estado de implementación A01–A19

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

Implementación común: src/adapters/chat2/ports.js; catálogo ejecutable: src/contracts/chat2/catalog.js; modelos: src/viewmodels/chat2/models.js. Un callback bloqueado está implementado como fallo explícito sin invocar servicios; no como funcionalidad de negocio terminada.

| Adapter | Puerto | Estado | Fuente leída | Alcance y límite |
| --- | --- | --- | --- | --- |
| A01 | advisor | UNSUPPORTED | src/services/chactivoOnboardingAssistantService.js | No hay endpoint de asesor IA pública. La guía local no es IA libre. |
| A02 | auth | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Login/logout booleanos; registro false ambiguo (email pendiente o fallo). Recovery espera B09. |
| A03 | policy | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Sólo estado comunitario de sesión; no contenido legal nuevo ni enforcement de cookies. |
| A04 | ahora | PARTIAL | src/services/esenciasService.js | Creación de Esencias existente. La suscripción puede emitir caché vacía después de error; lectura, agregación Ahora y reacciones no habilitadas. |
| A05 | opin | BLOCKED_CH01 | src/services/opinService.js; src/services/supabaseOpinService.js | B02: cutover, corpus, identidad y media. Sólo mappers puros; cero persistencia nueva. |
| A06 | rooms | BLOCKED_CH01 | src/pages/ChatPage.jsx; src/services/supabaseChatService.js; src/services/supabasePresenceService.js | B01/B04: no sustituir guards, antispam, clientId o controladores de ChatPage por llamadas directas. |
| A07 | privateChat | BLOCKED_CH01 | src/contexts/PrivateChatContext.jsx; src/services/supabasePrivateChatService.js | B01/B03: consentimiento servidor no garantizado; no crear conversación ni enviar desde CHAT2. |
| A08 | requests | BLOCKED_CH01 | src/services/supabasePrivateChatService.js | B01/B06: RPC pendientes del remoto; listado enviado/cancelación/expiración no completos. |
| A09 | people | PARTIAL | src/services/supabaseBaulService.js; src/services/supabasePrivateChatService.js | Conservar dominio Baúl y favoritos. No equiparar interés Baúl con interés Persona; follows y matches con error opaco no habilitados. |
| A10 | profile | PARTIAL | src/contexts/SupabaseAuthProvider.jsx; src/services/userService.js | Perfil propio/patch estricto/avatar. Perfil público actual tiene lectura ambigua y conflicto de corpus; álbum/comentarios sin soporte. |
| A11 | notifications | BLOCKED_CH01 | src/services/supabasePrivateChatService.js; src/services/systemNotificationsService.js | B01: schema/realtime pendiente; no crear registry ni otro listener. |
| A12 | preferences | UNSUPPORTED | src/services/supabaseProfileService.js; src/services/pushNotificationService.js | Guardar JSON no garantiza privacidad. Sin interfaz read/write granular fiable ni push Supabase. |
| A13 | safety | READY | src/services/blockService.js; src/services/reportService.js | READY sólo para block/unblock y reportes user/public-message/private-message + listado propio. Otros targets/evidencia/bloqueo en cascada no soportados. |
| A14 | security | PARTIAL | src/services/verificationService.js | Lectura de verificación de actividad; null es error no verificable. Sin selfie ni inventario/revocación de dispositivos. |
| A15 | account | UNSUPPORTED | src/contexts/SupabaseAuthProvider.jsx | No hay servicio de eliminación diferida, cancelación, reauth y jobs. |
| A16 | moderation | BLOCKED_PRODUCT_DECISION | src/pages/AdminPage.jsx; src/services/reportService.js; src/services/ticketService.js | B11: moderator vs admin; orquestación y permisos por acción no entregados. Conservar admin actual. |
| A17 | navigation | PARTIAL | src/App.jsx; src/routing/authGuard.js; src/contexts/ThemeContext.jsx | Intenciones sólo. B04/B12: router/guards y toggle React sin acuse no se implementan aquí. |
| A18 | media | PARTIAL | src/services/supabaseMediaService.js | Validación/avatar real; referencia opaca efímera. Media de salas/privados/OPIN depende de puertos bloqueados. |
| A19 | install | READY | src/components/ui/PWAInstallBanner.jsx; BeforeInstallPromptEvent | Wrapper del evento nativo que entrega el host existente, sin listeners nuevos. accepted no significa instalado. |

Estados de contrato: UNSUPPORTED=3, PARTIAL=8, BLOCKED_CH01=5, READY=2, BLOCKED_PRODUCT_DECISION=1. READY significa que el alcance delimitado del adapter tiene contrato y pruebas locales. No significa que todas las funciones de esa pantalla estén soportadas ni conectadas al host. Las capabilities deciden cada acción por separado.

A13 READY cubre bloqueo/desbloqueo y los tres targets de reporte soportados más listado propio. El listado de bloqueados, evidencia y reportes de OPIN siguen cerrados. A19 READY cubre el wrapper del evento nativo: sin bridge/evento del host, canPrompt=false; accepted no confirma instalación.

Se conservaron B01–B04. La revisión actual de CH01_A5_2_STEP2_PREFLIGHT_RESUME_REPORT.md informa STEP2_PREFLIGHT_BLOCKED y ensayo local; no aporta certificación remota que habilite los puertos Step2. El informe declara 71 CREATED / 6 REPLACED / 16 NOOP: esos números reemplazan sólo la descripción histórica leída, no prueban aplicación.

Referencias completas: [puertos](CHAT2_FRONTEND_PORTS_REFERENCE.md), [capabilities](CHAT2_CAPABILITY_MATRIX.md), [bloqueos](CHAT2_BLOCKED_FUNCTIONS.md), [pantallas](CHAT2_LOVABLE_CALLBACK_CONTRACT.md).
<!-- END_ARCHIVED_SOURCE_04 -->


---

<a id="fuente-05"></a>

# Anexo 05 — Referencia completa de puertos

> **Límite de esta copia:** CONTRATO PÚBLICO 1.0.0: entradas, resultados y límites.
> SHA256 origen: `8d63a86e49d57ef7aba786096ab856e4f43d85c9f1128452c19862f8641ff6f2`.

<!-- BEGIN_ARCHIVED_SOURCE_05 -->
# Referencia de puertos frontend

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

Entrada pública: createChat2Ports({getSession, services}) desde src/adapters/chat2/index.js. La factoría no importa SDK ni servicios de negocio. Ingeniería inyecta las funciones reales ya existentes; Lovable recibe sólo los puertos, callbacks y view models. La inyección no acepta una opción para certificar CH-01 o levantar bloqueos.

Toda llamada de negocio es asíncrona y devuelve exactamente uno de estos resultados:

```js
{ ok: true, data: /* proyección o confirmación explícita */ }
{ ok: false, code: /* código estable */, message: /* texto seguro */ }
```

Una Promise resuelta no basta. false, errores, respuestas ausentes y formas no confirmadas fallan. Los métodos booleanos exitosos devuelven data={confirmed:true}; no fabrican una entidad. Los detalles de SDK se sustituyen por un mensaje seguro. getCapabilities() es consulta síncrona de flags, no mutación ni autorización.

## Composición del host, pendiente de montaje

getSession() debe leer una referencia vigente del provider único y devolver {user,loading,authReady,sessionKey}. sessionKey es una revisión opaca del ciclo de sesión, no un access token; cambia al salir/entrar, incluso con el mismo usuario. No capturar un render viejo. Auth en hidratación o identidad id/uid inconsistente impide escrituras. Los IDs de actor salen de esa sesión, nunca de props o de me.

El host crea una instancia por ciclo de sesión y llama ports.dispose() al desmontar o cambiar ese ciclo. También borra recursos y drafts privados de la vista al cambiar sesión. Cada llamada privada compara scope al terminar y descarta resultados de la sesión anterior. El scope no cancela una petición ya enviada: SESSION_CHANGED/DISPOSED obliga a comprobar el resultado antes de reintentar una escritura. No hay rollback ni aborto de Storage prometido.

| Binding services | Fuente existente | Métodos exactos | Condición del host |
| --- | --- | --- | --- |
| auth | useAuth canónico: SupabaseAuthProvider.jsx | login(email,password), register(userData), logout(), updateProfile(patch) | Funciones del provider existente; getSession lee su snapshot vigente. |
| esencias | src/services/esenciasService.js | createEsencia(userId,username,avatar,mensaje) | Servicio existente; no se añade selector ni fallback. Ingeniería vincula sólo la configuración target ya validada. Lectura bloqueada por emisiones de caché tras error. |
| baul | src/services/supabaseBaulService.js | obtenerTarjetasRecientes(actorId,limit), darLike(personId) | Binding directo con estas firmas. No sustituir por tarjetaService con otras firmas ni por toggleLike. |
| favorites | src/services/supabasePrivateChatService.js | getFavorites(actorId), addToFavorites(actorId,personId), removeFromFavorites(actorId,personId) | Sólo favoritos: no activa privados, RPC o notificaciones pendientes. Estos métodos hacen assertActor y propagan errores. |
| blocks | src/services/blockService.js | blockUser(actorId,personId,{reason}), unblockUser(actorId,personId) | Servicio canónico existente. Sin implementación paralela del bloqueo. |
| reports | src/services/reportService.js | createReport(payload), getUserReports(actorId) | Sólo tipos user/public-message/private-message. Fuente crea status open; la notificación posterior puede fallar aunque el caso exista. |
| verification | src/services/verificationService.js | getUserVerificationStatus(actorId) | Actividad/conexiones; null es UNOBSERVABLE_READ, nunca verified=false. |
| media | src/services/supabaseMediaService.js | validateSupabaseImage(file), uploadProfilePhotoToSupabase(file,actorId) | Se conserva compresión/subida existente. La referencia opaca vive sólo en memoria del puerto. |
| theme | Bridge de lectura sobre ThemeContext existente | getSnapshot() → {theme} | Bridge pendiente de montaje. No crear ThemeProvider ni persistencia alternativos. |
| install | Bridge sobre el evento del PWAInstallBanner existente | getPromptEvent(), isInstalled() → boolean | Bridge pendiente: el componente actual no exporta sus handlers. Entregar el mismo evento conservado por el host y señal real appinstalled/standalone. Sin nuevo listener ni manifest/SW. |

Ejemplo de composición de ingeniería (pseudocódigo; no crear otro provider):

```js
const ports = createChat2Ports({
  getSession: () => ({ ...canonicalAuthRef.current, sessionKey: authCycleRevision }),
  services: {
    auth: canonicalAuthActions, esencias: existingEsenciasService,
    baul: existingSupabaseBaulService, favorites: existingSupabasePrivateChatService,
    blocks: existingBlockService, reports: existingReportService,
    verification: existingVerificationService, media: existingSupabaseMediaService,
    theme: { getSnapshot: () => ({ theme: canonicalThemeRef.current.theme }) },
    install: { getPromptEvent: () => existingDeferredPrompt, isInstalled: () => existingInstalledSignal },
  },
});
// Al cambiar el ciclo de sesión o desmontar: ports.dispose(); recursos.dispose().
```

Bindings ausentes mantienen sus flags false y devuelven MISSING_DEPENDENCY. No deben conectarse wrappers que tragan errores como arrays vacíos. El servicio canónico conserva su selección actual; CHAT2 no elige backend ni añade una rama Firebase. Montar el host requiere un cambio posterior fuera de este scope, con ingeniería y los contratos certificados que correspondan.

## Callbacks exactos

Entrada 'ninguno' significa llamar sin argumentos. Objetos de escritura admiten sólo sus claves documentadas. member requiere cuenta registrada; session permite salir a un invitado identificado; public no otorga permisos sobre datos privados.

| Callback | Entrada | Sesión | Confirmación / salida | Capability | Bloqueo fijo |
| --- | --- | --- | --- | --- | --- |
| advisor.ask | {question,history} | public | Sin endpoint | canAsk | UNSUPPORTED |
| auth.getSnapshot | ninguno | public | Proyección de getSession | canReadSession | — |
| auth.login | {email,password} | public | ===true; no inferir user de snapshot anterior | canLogin | — |
| auth.register | {username,email,password,age,profileRole,comuna,communityPolicyAccepted,communityPolicyVersion} | public | ===true; false→REGISTRATION_UNCONFIRMED, sin retry automático | canRegister | — |
| auth.logout | ninguno | session | ===true | canLogout | — |
| auth.requestPasswordReset | {email} | public | B09 callback sin contrato | canRequestPasswordReset | BLOCKED_PRODUCT_DECISION |
| auth.resetPassword | {password} | public | B09 sesión recovery sin contrato | canResetPassword | BLOCKED_PRODUCT_DECISION |
| policy.getSnapshot | ninguno | public | accepted/version desde sesión; no aceptación inventada | canReadCommunityPolicy | — |
| policy.saveCookies | {categories} | public | Falta enforcement | canSaveCookies | UNSUPPORTED |
| policy.getLegalContent | {slug} | public | Textos requieren aprobación | canReadLegalContent | BLOCKED_PRODUCT_DECISION |
| ahora.createEsencia | {body} | member | Objeto con id/autor/texto confirmado | canCreateEsencia | — |
| ahora.watchEsencias | onState(state) | member | El prune del servicio puede emitir caché vacía tras error; falta procedencia de recuperación | canWatchEsencias | UNOBSERVABLE_READ |
| ahora.loadSummary | ninguno | member | Agregación fuentes bloqueadas | canLoadSummary | BLOCKED_CH01 |
| ahora.reactEsencia | {id} | member | No API | canReactEsencia | UNSUPPORTED |
| opin.load | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canLoad | BLOCKED_CH01 |
| opin.create | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canCreate | BLOCKED_CH01 |
| opin.edit | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canEdit | BLOCKED_CH01 |
| opin.setStatus | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canSetStatus | BLOCKED_CH01 |
| opin.remove | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canRemove | BLOCKED_CH01 |
| opin.like | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canLike | BLOCKED_CH01 |
| opin.react | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canReact | BLOCKED_CH01 |
| opin.listComments | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canListComments | BLOCKED_CH01 |
| opin.comment | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canComment | BLOCKED_CH01 |
| opin.deleteComment | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canDeleteComment | BLOCKED_CH01 |
| opin.save | Ver contrato bloqueado B02 | member | Sin llamada al servicio | canSave | BLOCKED_CH01 |
| rooms.list | roomId/clientId/controlador real requeridos | member | B01/B04 | canList | BLOCKED_CH01 |
| rooms.watchMessages | roomId/clientId/controlador real requeridos | member | B01/B04 | canWatchMessages | BLOCKED_CH01 |
| rooms.send | roomId/clientId/controlador real requeridos | member | B01/B04 | canSend | BLOCKED_CH01 |
| rooms.retry | roomId/clientId/controlador real requeridos | member | B01/B04 | canRetry | BLOCKED_CH01 |
| rooms.react | roomId/clientId/controlador real requeridos | member | B01/B04 | canReact | BLOCKED_CH01 |
| rooms.joinPresence | roomId/clientId/controlador real requeridos | member | B01/B04 | canJoinPresence | BLOCKED_CH01 |
| rooms.watchPresence | roomId/clientId/controlador real requeridos | member | B01/B04 | canWatchPresence | BLOCKED_CH01 |
| rooms.leavePresence | roomId/clientId/controlador real requeridos | member | B01/B04 | canLeavePresence | BLOCKED_CH01 |
| privateChat.open | conversationId/clientId de fuente autoritativa | member | B01/B03 | canOpen | BLOCKED_CH01 |
| privateChat.watchInbox | conversationId/clientId de fuente autoritativa | member | B01/B03 | canWatchInbox | BLOCKED_CH01 |
| privateChat.watchMessages | conversationId/clientId de fuente autoritativa | member | B01/B03 | canWatchMessages | BLOCKED_CH01 |
| privateChat.send | conversationId/clientId de fuente autoritativa | member | B01/B03 | canSend | BLOCKED_CH01 |
| privateChat.retry | conversationId/clientId de fuente autoritativa | member | B01/B03 | canRetry | BLOCKED_CH01 |
| privateChat.markRead | conversationId/clientId de fuente autoritativa | member | B01/B03 | canMarkRead | BLOCKED_CH01 |
| privateChat.setTyping | conversationId/clientId de fuente autoritativa | member | B01/B03 | canSetTyping | BLOCKED_CH01 |
| privateChat.shareContact | conversationId/clientId de fuente autoritativa | member | B01/B03 | canShareContact | BLOCKED_CH01 |
| requests.list | requestId/personId real; sin actor del cliente | member | B01/B06 | canList | BLOCKED_CH01 |
| requests.send | requestId/personId real; sin actor del cliente | member | B01/B06 | canSend | BLOCKED_CH01 |
| requests.accept | requestId/personId real; sin actor del cliente | member | B01/B06 | canAccept | BLOCKED_CH01 |
| requests.reject | requestId/personId real; sin actor del cliente | member | B01/B06 | canReject | BLOCKED_CH01 |
| requests.cancel | {requestId} | member | No API/ciclo completo | canCancel | UNSUPPORTED |
| requests.resend | {requestId} | member | No API/ciclo completo | canResend | UNSUPPORTED |
| requests.expire | {requestId} | member | No API/ciclo completo | canExpire | UNSUPPORTED |
| people.listBaulCards | {limit?} | member | Array; throws preservado; presencia desconocida | canReadBaulCards | — |
| people.getFavorites | ninguno | member | Array; binding directo sin catch vacío | canReadFavorites | — |
| people.addFavorite | {personId} | member | success===true | canAddFavorite | — |
| people.removeFavorite | {personId} | member | success===true | canRemoveFavorite | — |
| people.addBaulInterest | {personId} | member | success===true y liked===true; no match local | canAddBaulInterest | — |
| people.setBaulInterest | {personId,interested:boolean} | member | quitarLike puede confirmar liked=false a partir de respuesta ausente | canSetBaulInterest | UNOBSERVABLE_READ |
| people.listMatches | ninguno | member | obtenerMisMatches traga errores→[] | canReadMatches | UNOBSERVABLE_READ |
| people.followPerson | {personId} | member | No fachada persona | canFollowPerson | UNSUPPORTED |
| people.setPersonInterest | {personId,interested} | member | Baúl != Persona sin decisión | canSetPersonInterest | BLOCKED_PRODUCT_DECISION |
| profile.getOwn | ninguno | member | Proyección del usuario hidratado | canReadOwn | — |
| profile.updateOwn | {username?,displayName?,bio?,age?,profileRole?,comuna?} | member | ===true; campos desconocidos rechazados | canUpdateOwn | — |
| profile.setAvatar | {mediaRef} | member | ===true; referencia de avatar propia de esta sesión | canSetAvatar | — |
| profile.getPublic | {personId} | member | Error/notfound ambiguo; corpus mixto | canReadPublic | UNOBSERVABLE_READ |
| profile.listPhotos | Sin contrato persistente | member | No simular | canListPhotos | UNSUPPORTED |
| profile.likePhoto | Sin contrato persistente | member | No simular | canLikePhoto | UNSUPPORTED |
| profile.sendComment | Sin contrato persistente | member | No simular | canSendComment | UNSUPPORTED |
| profile.listReceivedComments | Sin contrato persistente | member | No simular | canListReceivedComments | UNSUPPORTED |
| profile.deleteComment | Sin contrato persistente | member | No simular | canDeleteComment | UNSUPPORTED |
| notifications.watch | notificationId(s) reales | member | B01; conservar registry actual | canWatch | BLOCKED_CH01 |
| notifications.markRead | notificationId(s) reales | member | B01; conservar registry actual | canMarkRead | BLOCKED_CH01 |
| notifications.markAllLoadedRead | notificationId(s) reales | member | B01; conservar registry actual | canMarkAllLoadedRead | BLOCKED_CH01 |
| notifications.remove | notificationId(s) reales | member | B01; conservar registry actual | canRemove | BLOCKED_CH01 |
| preferences.updatePrivacy | Sin contrato de enforcement/transporte | member | No guardar JSON como garantía | canUpdatePrivacy | UNSUPPORTED |
| preferences.enablePush | Sin contrato de enforcement/transporte | member | No guardar JSON como garantía | canEnablePush | UNSUPPORTED |
| preferences.weeklyEmail | Sin contrato de enforcement/transporte | member | No guardar JSON como garantía | canWeeklyEmail | UNSUPPORTED |
| safety.block | {personId,reason?} | member | ===true | canBlock | — |
| safety.unblock | {personId} | member | ===true | canUnblock | — |
| safety.report | {targetType,targetId,personId?,reason,details?} | member | UUID/id real no vacío; tres tipos soportados | canReport | — |
| safety.listOwnReports | ninguno | member | Array; error propagado | canReadOwnReports | — |
| safety.listBlocked | ninguno | member | Suscripción sin canal fiable de error | canReadBlocked | UNOBSERVABLE_READ |
| security.getActivityVerification | ninguno | member | Objeto; null→UNOBSERVABLE_READ | canReadActivityVerification | — |
| security.verifyIdentity | Sin soporte | member | No selfie ni revocación ficticia | canVerifyIdentity | UNSUPPORTED |
| security.listSessions | Sin soporte | member | No selfie ni revocación ficticia | canListSessions | UNSUPPORTED |
| security.revokeSession | Sin soporte | member | No selfie ni revocación ficticia | canRevokeSession | UNSUPPORTED |
| account.reauthenticate | Sin servicio | member | No fecha local ni logout como borrado | canReauthenticate | UNSUPPORTED |
| account.scheduleDeletion | Sin servicio | member | No fecha local ni logout como borrado | canScheduleDeletion | UNSUPPORTED |
| account.cancelDeletion | Sin servicio | member | No fecha local ni logout como borrado | canCancelDeletion | UNSUPPORTED |
| account.getDeletionStatus | Sin servicio | member | No fecha local ni logout como borrado | canGetDeletionStatus | UNSUPPORTED |
| moderation.listReports | Matriz permisos pendiente | member | B11; admin actual intacto | canListReports | BLOCKED_PRODUCT_DECISION |
| moderation.applyDecision | Matriz permisos pendiente | member | B11; admin actual intacto | canApplyDecision | BLOCKED_PRODUCT_DECISION |
| moderation.replyTicket | Matriz permisos pendiente | member | B11; admin actual intacto | canReplyTicket | BLOCKED_PRODUCT_DECISION |
| moderation.updateRoom | Matriz permisos pendiente | member | B11; admin actual intacto | canUpdateRoom | BLOCKED_PRODUCT_DECISION |
| moderation.broadcast | Matriz permisos pendiente | member | B11; admin actual intacto | canBroadcast | BLOCKED_PRODUCT_DECISION |
| navigation.intent | {destination,entityId?} | public | Objeto de intención allowlist; no href/guard/redirect | canDescribeDestination | — |
| navigation.getTheme | ninguno | public | light/dark del ThemeContext del host | canReadTheme | — |
| navigation.toggleTheme | ninguno | public | React toggleTheme retorna void sin acuse; falta bridge | canToggleTheme | UNSUPPORTED |
| media.validateImage | {file} | public | valid===true; JPG/PNG/WebP, 1..10MiB | canValidateImage | — |
| media.uploadAvatar | {file} | member | Metadata real, HTTPS, <=80KiB; no guardar perfil todavía | canUploadAvatar | — |
| media.uploadRoomImage | Hilo/corpus bloqueado | member | No orphan uploads hacia flujos bloqueados | canUploadRoomImage | BLOCKED_CH01 |
| media.uploadPrivateImage | Hilo/corpus bloqueado | member | No orphan uploads hacia flujos bloqueados | canUploadPrivateImage | BLOCKED_CH01 |
| media.uploadOpinImage | Hilo/corpus bloqueado | member | No orphan uploads hacia flujos bloqueados | canUploadOpinImage | BLOCKED_CH01 |
| install.getSnapshot | ninguno | public | Evento nativo del host + isInstalled | canReadInstallState | — |
| install.prompt | ninguno | public | userChoice accepted/dismissed; instalado sólo señal host | canPrompt | — |

Salidas de lectura: auth.getSnapshot→Auth; policy.getSnapshot→{accepted,version}; profile.getOwn→Profile; people.listBaulCards→Person[]; people.getFavorites→Favorite[]; safety.listOwnReports→Report[]; security.getActivityVerification→{kind:'activity',verified,consecutiveDays}; navigation.getTheme→{theme,persistsDarkOnReload:false}; install.getSnapshot→{canPrompt,installed}. Los mappers de flujos bloqueados son puros y no crean consultas.

Salidas de escritura: auth login/register/logout, profile updateOwn/setAvatar, favorito y block/unblock→{confirmed:true}; ahora.createEsencia→Esencia; people.addBaulInterest→Interest con domain='baul'; safety.report→{id,status:'open'}; media.uploadAvatar→Media; install.prompt→{outcome:'accepted'|'dismissed',installed:boolean}. navigation.intent→{destination,entityId:null|string} describe un destino y no cambia de ruta.

## Límites de entrada y persistencia

- Registro: username no vacío ≤40, email no vacío ≤320, password 6..1000, edad entera 18..120, profileRole de la normalización real, comuna opcional, aceptación=true y versión de política presente ≤40. El host suministra la versión vigente; la capa no la inventa. false del provider es REGISTRATION_UNCONFIRMED: puede haber cuenta creada sin sesión; revisar correo y no reintentar automáticamente.
- Perfil: sólo username, displayName, bio, age, profileRole, comuna. Límites locales 40/120/800/80 en los campos de texto respectivos; username no vacío; edad null o 18..120; rol de perfil válido. Se rechaza cualquier clave extra (role, verified, premium, teléfono, álbum, availability, interests, etc.). updateProfile=true confirma el contrato del provider, no una nueva certificación de columnas/RLS.
- Favorito y bloqueo usan personId real distinto del actor. Favorito de conversación no existe. Reporte usa targetType user/public-message/private-message; para mensajes personId es el autor reportado y targetId el mensaje. reason ≤120 no vacío, details opcional ≤1000. No se envía targetId genérico al servicio: cada campo se tipa antes de llamar. Reportar y bloquear son operaciones separadas con dos resultados.
- Esencia: body de 3..300 caracteres tras trim, autor de sesión. Creación no habilita feed/reacciones. No se inventa cuota de autor.
- Baúl: limit 1..120 (default100), proyección visible del servicio. presencia='unknown'. addBaulInterest exige liked=true del servicio y no crea conversación. Retirar interés sigue bloqueado: el servicio puede convertir resultado ausente en liked=false. Persona genérica y tarjeta Baúl no se equiparan.
- Media: file JPEG/PNG/WebP, entrada 1..10MiB; servicio existente comprime avatar a ≤80KiB. uploadAvatar no modifica perfil. data.ref es handle opaco de esa instancia/sesión, no ID de negocio; setAvatar({mediaRef}) sólo admite ese handle propio. La metadata de persistencia queda dentro del adapter; no guardar ref en BD/localStorage. Usar indicador indeterminado. Sin progreso por bytes, aborto en vuelo, galería o uploads de flujos bloqueados.
- Instalación: getPromptEvent entrega el mismo evento nativo mientras esté disponible; prompt se consume una vez. userChoice=accepted confirma aceptación del prompt, no instalación. isInstalled debe provenir de señal nativa/standalone. No fallback con timers.

## Carga y errores

createResourceController(loader,{getScope,isEmpty}) es utilitario de estado para lecturas que ya devuelven Result. Expone getSnapshot(), subscribe(listener)→cleanup, load(input)→Promise<Result>, clear(), dispose(). No se usa para mutaciones: una instancia por consulta/argumentos; load concurrente comparte el pending actual. Para cambiar filtro/argumentos, limpiar o crear otro recurso. getScope usa el mismo ciclo de sesión del host y getSnapshot se lee al cambiarlo.

Snapshot {status:'idle'|'loading'|'populated'|'empty'|'error',data:null|T,error:null|{code,message}}. Sólo [] confirmado es empty por defecto; singular null no significa vacío salvo contrato explícito e isEmpty del host. Error borra data y conserva error hasta reintento real. No hay timer, store de producto, caché de backend o listener realtime nuevo. El host conserva draft en fallo. Operaciones mutantes tienen BUSY por callback mientras están pendientes; ese bloqueo local no reemplaza idempotencia clientId del backend.

Códigos: INVALID_INPUT, INVALID_RESPONSE, AUTH_PENDING, AUTH_REQUIRED, SESSION_CHANGED, MISSING_DEPENDENCY, BLOCKED_CH01, BLOCKED_PRODUCT_DECISION, UNSUPPORTED, NOT_CONFIRMED, REGISTRATION_UNCONFIRMED, UNOBSERVABLE_READ, BUSY, DISPOSED, FORBIDDEN, SERVICE_ERROR. Ante resultado no confirmado no mostrar éxito ni lanzar retry automático.
<!-- END_ARCHIVED_SOURCE_05 -->


---

<a id="fuente-06"></a>

# Anexo 06 — Referencia de modelos de vista

> **Límite de esta copia:** FORMAS PÚBLICAS: modelos puros; una forma futura no habilita persistencia.
> SHA256 origen: `c0d249afdafaf4ebfbcb382ac099010d0dbd718c7e130a70c416312cff292890`.

<!-- BEGIN_ARCHIVED_SOURCE_06 -->
# Referencia de view models

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Los 20 modelos se exportan por nombre y en VIEW_MODELS desde src/viewmodels/chat2/models.js. Son proyecciones puras sin consultas, SDK ni mutaciones. Sus claves estables se prueban; no se pasa el objeto fuente crudo a Lovable. null significa desconocido, nunca cero medido, edad inferida o fecha actual inventada. Arrays vacíos sólo describen la entrada ya confirmada por el servicio, no recuperan errores.

| Modelo | Claves estables |
| --- | --- |
| Auth | state, loading, user, communityPolicy |
| User | id, displayName, avatarUrl, age, profileRole, comuna, bio, verification |
| Profile | id, displayName, avatarUrl, age, profileRole, comuna, bio, verification, visible, hasPhotoAlbum, receivedCommentsSupported |
| OPIN | id, authorId, body, title, rawStatus, status, intent, createdAt, expiresAt, imageUrl |
| OPINComment | id, authorId, body, createdAt |
| OPINReaction | postId, likeCount, reactionCounts, liked, selectedReaction |
| Esencia | id, authorId, body, createdAt, expiresAt |
| Room | id, name, description, access |
| RoomPresence | roomId, personId, online, availableForChat, lastSeenAt |
| Conversation | id, participantIds, counterpartId, unread, unreadMessageCount, lastMessage, lastMessageAt |
| PrivateMessage | id, clientId, authorId, body, type, imageUrl, createdAt, status, replyTo |
| PrivateRequest | id, senderId, recipientId, body, status, createdAt, conversationId, expiresAt |
| Notification | id, type, title, body, read, createdAt, intent, targetState |
| Person | id, displayName, avatarUrl, age, profileRole, comuna, bio, intent, presence |
| Favorite | personId, createdAt |
| Interest | personId, domain, interested, matched, matchId |
| Match | id, participantIds, status, read, createdAt, updatedAt |
| Media | ref, url, mimeType, size |
| Block | personId, createdAt |
| Report | id, status, reason, details, createdAt, resolvedAt |

Reglas de interpretación:

- Auth.state: hydrating/signed-out/guest/member. Mientras hidrata, user=null y política desconocida. No incluye email, teléfono, claims, rol de autorización ni tokens. communityPolicy={accepted:boolean|null,version:string|null} no concede acceso.
- User/Profile.verification={kind:'activity',verified:boolean|null}; no selfie ni identidad. Profile.visible es el booleano existente, no audiencia sólo conversaciones.
- OPIN conserva rawStatus. buscando/hablando/quiero_mas/active→active; pausado/paused→paused; cerrado/closed→closed; hidden/deleted→unavailable; expired→expired; cualquier otro→unknown. El mapper no escribe esos estados ni traduce taxonomías. OPINReaction separa likeCount/reactionCounts; valores ausentes no se convierten a cero.
- Esencia es otro dominio y tiene su propio ID/autor/expiración de fuente. No se crea un OPIN kind=esencia. Room.access='undetermined': existir en un mapper no abre una sala. RoomPresence recibe roomId explícito: no significa presencia global.
- Conversation.unread es boolean|null y unreadMessageCount=null; counterpartId sólo se deriva de exactamente dos miembros incluyendo al viewer. No crear membresía ni conversación al mapear.
- PrivateMessage.status se deriva de receipts de receptores, excluyendo el del remitente: read/delivered/sent. Sólo usar el mapper sobre mensajes persistidos normalizados cuando se habilite su puerto; drafts/reintentos pendientes o fallidos necesitan su estado local separado. replyTo se proyecta a {messageId,displayName,body,type}; no se expone mediaBucket/mediaPath.
- PrivateRequest no inventa dirección sin actor ni siete días de caducidad: expiresAt=null. Notification.targetState='unresolved'; su intent no autoriza el deep link. El host valida entidad/permiso y resuelve stale/notfound/forbidden al abrir.
- Person es proyección de tarjeta Baúl, no directorio global. age usa edad ya filtrada por la fuente; presence='unknown'. Favorite es persona privada del dueño. Interest.domain='baul'; matched proviene de isMatch del servicio. Match preserva el ID del servidor, incluso compuesto; no lo recalcula ni genera chat.
- Media contiene {ref,url,mimeType,size}. No incluye bucket/path/SDK. url ya resuelta sirve sólo para render; puede contener una firma del proveedor y no es un identificador persistente. ref de upload es efímero y no se almacena como ID remoto. displayURL admite HTTPS o ruta relativa desde raíz; rechaza blob:, javascript: y paths sin resolver. No implementa refresco firmado aquí.
- Fechas son ISO UTC o null; toISO acepta fechas normalizadas y timestamps del servicio sin inventar ahora. Grouping visual por America/Santiago queda a la presentación, sin cambiar fechas persistidas. ID='me', IDs vacíos o ausentes se rechazan. No se convierten UIDs históricos a UUID.

## Ejemplos de forma (fixtures de pruebas; nunca datos de producto)

### Auth

```json
{
  "state": "member",
  "loading": false,
  "user": {
    "id": "actor-1",
    "displayName": "Ana",
    "avatarUrl": "https://example.test/avatar.jpg",
    "age": 30,
    "profileRole": "Activo",
    "comuna": "Santiago",
    "bio": "Hola",
    "verification": {
      "kind": "activity",
      "verified": false
    }
  },
  "communityPolicy": {
    "accepted": true,
    "version": "existing-policy-version"
  }
}
```

### User

```json
{
  "id": "actor-1",
  "displayName": "Ana",
  "avatarUrl": "https://example.test/avatar.jpg",
  "age": 30,
  "profileRole": "Activo",
  "comuna": "Santiago",
  "bio": "Hola",
  "verification": {
    "kind": "activity",
    "verified": false
  }
}
```

### Profile

```json
{
  "id": "actor-1",
  "displayName": "Ana",
  "avatarUrl": "https://example.test/avatar.jpg",
  "age": 30,
  "profileRole": "Activo",
  "comuna": "Santiago",
  "bio": "Hola",
  "verification": {
    "kind": "activity",
    "verified": false
  },
  "visible": null,
  "hasPhotoAlbum": false,
  "receivedCommentsSupported": false
}
```

### OPIN

```json
{
  "id": "post-1",
  "authorId": "actor-1",
  "body": "Texto",
  "title": null,
  "rawStatus": "hablando",
  "status": "active",
  "intent": null,
  "createdAt": null,
  "expiresAt": null,
  "imageUrl": null
}
```

### OPINComment

```json
{
  "id": "comment-1",
  "authorId": "actor-1",
  "body": "Hola",
  "createdAt": null
}
```

### OPINReaction

```json
{
  "postId": "post-1",
  "likeCount": 2,
  "reactionCounts": {
    "heart": 3
  },
  "liked": null,
  "selectedReaction": null
}
```

### Esencia

```json
{
  "id": "esencia-1",
  "authorId": "actor-1",
  "body": "Hola mundo",
  "createdAt": "1970-01-01T00:00:01.000Z",
  "expiresAt": "1970-01-01T00:00:02.000Z"
}
```

### Room

```json
{
  "id": "principal",
  "name": "Sala",
  "description": null,
  "access": "undetermined"
}
```

### RoomPresence

```json
{
  "roomId": "principal",
  "personId": "actor-1",
  "online": true,
  "availableForChat": false,
  "lastSeenAt": null
}
```

### Conversation

```json
{
  "id": "conversation-1",
  "participantIds": [
    "actor-1",
    "peer-1"
  ],
  "counterpartId": "peer-1",
  "unread": true,
  "unreadMessageCount": null,
  "lastMessage": null,
  "lastMessageAt": null
}
```

### PrivateMessage

```json
{
  "id": "message-1",
  "clientId": null,
  "authorId": "actor-1",
  "body": "Hola",
  "type": "text",
  "imageUrl": null,
  "createdAt": null,
  "status": "sent",
  "replyTo": null
}
```

### PrivateRequest

```json
{
  "id": "request-1",
  "senderId": "actor-1",
  "recipientId": "peer-1",
  "body": null,
  "status": "pending",
  "createdAt": null,
  "conversationId": null,
  "expiresAt": null
}
```

### Notification

```json
{
  "id": "notification-1",
  "type": null,
  "title": null,
  "body": "Hola",
  "read": false,
  "createdAt": null,
  "intent": {
    "destination": "chat-private",
    "entityId": "conversation-1"
  },
  "targetState": "unresolved"
}
```

### Person

```json
{
  "id": "peer-1",
  "displayName": "Otro",
  "avatarUrl": null,
  "age": null,
  "profileRole": null,
  "comuna": null,
  "bio": null,
  "intent": null,
  "presence": "unknown"
}
```

### Favorite

```json
{
  "personId": "peer-1",
  "createdAt": null
}
```

### Interest

```json
{
  "personId": "peer-1",
  "domain": "baul",
  "interested": false,
  "matched": false,
  "matchId": null
}
```

### Match

```json
{
  "id": "stable_server_composite_key",
  "participantIds": [
    "actor-1",
    "peer-1"
  ],
  "status": null,
  "read": null,
  "createdAt": null,
  "updatedAt": null
}
```

### Media

```json
{
  "ref": "upload:1",
  "url": "https://example.test/image.png",
  "mimeType": "image/png",
  "size": 80000
}
```

### Block

```json
{
  "personId": "peer-1",
  "createdAt": null
}
```

### Report

```json
{
  "id": "report-1",
  "status": "open",
  "reason": null,
  "details": null,
  "createdAt": null,
  "resolvedAt": null
}
```

Los mappers de OPIN/chat/solicitudes/notificaciones existen como contrato futuro, pero sus puertos siguen bloqueados. Un ejemplo serializable no es una prueba end to end ni habilita su fuente.
<!-- END_ARCHIVED_SOURCE_06 -->


---

<a id="fuente-07"></a>

# Anexo 07 — Matriz de capabilities del contrato

> **Límite de esta copia:** CAPABILITIES: intersección con bindings/sesión; no autorización servidor.
> SHA256 origen: `eb805a2c49e5cb97f020803be3a33fc680f5d0da2615cf71a5bd7fcc9fef9ca0`.

<!-- BEGIN_ARCHIVED_SOURCE_07 -->
# Matriz de capabilities

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Cada puerto expone getCapabilities() de sólo lectura. Los flags se recalculan al consultarlos; el host debe volver a leerlos al cambiar sesión, bindings o estado PWA. true significa que existe el binding admitido y la precondición local permite invocarlo; el servidor sigue decidiendo permisos. No certifica el remoto ni garantiza que la operación vaya a tener éxito. La categoría READY de un adapter no habilita todos sus controles.

Sin bindings, todos los flags de acciones que necesitan servicios permanecen false. Lecturas de sesión y descripción de destinos pueden funcionar sin ellos. authReady/loading/sessionKey y actor válido son obligatorios para member/session. Instalación exige señal/evento real. Un bloqueo fijo siempre produce false incluso si alguien inyecta un método homónimo.

| Adapter | Callback | Flag | Condición para true |
| --- | --- | --- | --- |
| A01 | advisor.ask | canAsk | false fijo: UNSUPPORTED |
| A02 | auth.getSnapshot | canReadSession | Precondición pública; snapshot/intención pura |
| A02 | auth.login | canLogin | Precondición pública; binding auth.login |
| A02 | auth.register | canRegister | Precondición pública; binding auth.register |
| A02 | auth.logout | canLogout | Sesión identificada vigente; binding auth.logout |
| A02 | auth.requestPasswordReset | canRequestPasswordReset | false fijo: BLOCKED_PRODUCT_DECISION |
| A02 | auth.resetPassword | canResetPassword | false fijo: BLOCKED_PRODUCT_DECISION |
| A03 | policy.getSnapshot | canReadCommunityPolicy | Precondición pública; snapshot/intención pura |
| A03 | policy.saveCookies | canSaveCookies | false fijo: UNSUPPORTED |
| A03 | policy.getLegalContent | canReadLegalContent | false fijo: BLOCKED_PRODUCT_DECISION |
| A04 | ahora.createEsencia | canCreateEsencia | Sesión registrada vigente; binding esencias.createEsencia |
| A04 | ahora.watchEsencias | canWatchEsencias | false fijo: UNOBSERVABLE_READ |
| A04 | ahora.loadSummary | canLoadSummary | false fijo: BLOCKED_CH01 |
| A04 | ahora.reactEsencia | canReactEsencia | false fijo: UNSUPPORTED |
| A05 | opin.load | canLoad | false fijo: BLOCKED_CH01 |
| A05 | opin.create | canCreate | false fijo: BLOCKED_CH01 |
| A05 | opin.edit | canEdit | false fijo: BLOCKED_CH01 |
| A05 | opin.setStatus | canSetStatus | false fijo: BLOCKED_CH01 |
| A05 | opin.remove | canRemove | false fijo: BLOCKED_CH01 |
| A05 | opin.like | canLike | false fijo: BLOCKED_CH01 |
| A05 | opin.react | canReact | false fijo: BLOCKED_CH01 |
| A05 | opin.listComments | canListComments | false fijo: BLOCKED_CH01 |
| A05 | opin.comment | canComment | false fijo: BLOCKED_CH01 |
| A05 | opin.deleteComment | canDeleteComment | false fijo: BLOCKED_CH01 |
| A05 | opin.save | canSave | false fijo: BLOCKED_CH01 |
| A06 | rooms.list | canList | false fijo: BLOCKED_CH01 |
| A06 | rooms.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 |
| A06 | rooms.send | canSend | false fijo: BLOCKED_CH01 |
| A06 | rooms.retry | canRetry | false fijo: BLOCKED_CH01 |
| A06 | rooms.react | canReact | false fijo: BLOCKED_CH01 |
| A06 | rooms.joinPresence | canJoinPresence | false fijo: BLOCKED_CH01 |
| A06 | rooms.watchPresence | canWatchPresence | false fijo: BLOCKED_CH01 |
| A06 | rooms.leavePresence | canLeavePresence | false fijo: BLOCKED_CH01 |
| A07 | privateChat.open | canOpen | false fijo: BLOCKED_CH01 |
| A07 | privateChat.watchInbox | canWatchInbox | false fijo: BLOCKED_CH01 |
| A07 | privateChat.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 |
| A07 | privateChat.send | canSend | false fijo: BLOCKED_CH01 |
| A07 | privateChat.retry | canRetry | false fijo: BLOCKED_CH01 |
| A07 | privateChat.markRead | canMarkRead | false fijo: BLOCKED_CH01 |
| A07 | privateChat.setTyping | canSetTyping | false fijo: BLOCKED_CH01 |
| A07 | privateChat.shareContact | canShareContact | false fijo: BLOCKED_CH01 |
| A08 | requests.list | canList | false fijo: BLOCKED_CH01 |
| A08 | requests.send | canSend | false fijo: BLOCKED_CH01 |
| A08 | requests.accept | canAccept | false fijo: BLOCKED_CH01 |
| A08 | requests.reject | canReject | false fijo: BLOCKED_CH01 |
| A08 | requests.cancel | canCancel | false fijo: UNSUPPORTED |
| A08 | requests.resend | canResend | false fijo: UNSUPPORTED |
| A08 | requests.expire | canExpire | false fijo: UNSUPPORTED |
| A09 | people.listBaulCards | canReadBaulCards | Sesión registrada vigente; binding baul.obtenerTarjetasRecientes |
| A09 | people.getFavorites | canReadFavorites | Sesión registrada vigente; binding favorites.getFavorites |
| A09 | people.addFavorite | canAddFavorite | Sesión registrada vigente; binding favorites.addToFavorites |
| A09 | people.removeFavorite | canRemoveFavorite | Sesión registrada vigente; binding favorites.removeFromFavorites |
| A09 | people.addBaulInterest | canAddBaulInterest | Sesión registrada vigente; binding baul.darLike |
| A09 | people.setBaulInterest | canSetBaulInterest | false fijo: UNOBSERVABLE_READ |
| A09 | people.listMatches | canReadMatches | false fijo: UNOBSERVABLE_READ |
| A09 | people.followPerson | canFollowPerson | false fijo: UNSUPPORTED |
| A09 | people.setPersonInterest | canSetPersonInterest | false fijo: BLOCKED_PRODUCT_DECISION |
| A10 | profile.getOwn | canReadOwn | Sesión registrada vigente; snapshot/intención pura |
| A10 | profile.updateOwn | canUpdateOwn | Sesión registrada vigente; binding auth.updateProfile |
| A10 | profile.setAvatar | canSetAvatar | Sesión registrada vigente; binding auth.updateProfile |
| A10 | profile.getPublic | canReadPublic | false fijo: UNOBSERVABLE_READ |
| A10 | profile.listPhotos | canListPhotos | false fijo: UNSUPPORTED |
| A10 | profile.likePhoto | canLikePhoto | false fijo: UNSUPPORTED |
| A10 | profile.sendComment | canSendComment | false fijo: UNSUPPORTED |
| A10 | profile.listReceivedComments | canListReceivedComments | false fijo: UNSUPPORTED |
| A10 | profile.deleteComment | canDeleteComment | false fijo: UNSUPPORTED |
| A11 | notifications.watch | canWatch | false fijo: BLOCKED_CH01 |
| A11 | notifications.markRead | canMarkRead | false fijo: BLOCKED_CH01 |
| A11 | notifications.markAllLoadedRead | canMarkAllLoadedRead | false fijo: BLOCKED_CH01 |
| A11 | notifications.remove | canRemove | false fijo: BLOCKED_CH01 |
| A12 | preferences.updatePrivacy | canUpdatePrivacy | false fijo: UNSUPPORTED |
| A12 | preferences.enablePush | canEnablePush | false fijo: UNSUPPORTED |
| A12 | preferences.weeklyEmail | canWeeklyEmail | false fijo: UNSUPPORTED |
| A13 | safety.block | canBlock | Sesión registrada vigente; binding blocks.blockUser |
| A13 | safety.unblock | canUnblock | Sesión registrada vigente; binding blocks.unblockUser |
| A13 | safety.report | canReport | Sesión registrada vigente; binding reports.createReport |
| A13 | safety.listOwnReports | canReadOwnReports | Sesión registrada vigente; binding reports.getUserReports |
| A13 | safety.listBlocked | canReadBlocked | false fijo: UNOBSERVABLE_READ |
| A14 | security.getActivityVerification | canReadActivityVerification | Sesión registrada vigente; binding verification.getUserVerificationStatus |
| A14 | security.verifyIdentity | canVerifyIdentity | false fijo: UNSUPPORTED |
| A14 | security.listSessions | canListSessions | false fijo: UNSUPPORTED |
| A14 | security.revokeSession | canRevokeSession | false fijo: UNSUPPORTED |
| A15 | account.reauthenticate | canReauthenticate | false fijo: UNSUPPORTED |
| A15 | account.scheduleDeletion | canScheduleDeletion | false fijo: UNSUPPORTED |
| A15 | account.cancelDeletion | canCancelDeletion | false fijo: UNSUPPORTED |
| A15 | account.getDeletionStatus | canGetDeletionStatus | false fijo: UNSUPPORTED |
| A16 | moderation.listReports | canListReports | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.applyDecision | canApplyDecision | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.replyTicket | canReplyTicket | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.updateRoom | canUpdateRoom | false fijo: BLOCKED_PRODUCT_DECISION |
| A16 | moderation.broadcast | canBroadcast | false fijo: BLOCKED_PRODUCT_DECISION |
| A17 | navigation.intent | canDescribeDestination | Precondición pública; snapshot/intención pura |
| A17 | navigation.getTheme | canReadTheme | Precondición pública; binding theme.getSnapshot |
| A17 | navigation.toggleTheme | canToggleTheme | false fijo: UNSUPPORTED |
| A18 | media.validateImage | canValidateImage | Precondición pública; binding media.validateSupabaseImage |
| A18 | media.uploadAvatar | canUploadAvatar | Sesión registrada vigente; binding media.uploadProfilePhotoToSupabase |
| A18 | media.uploadRoomImage | canUploadRoomImage | false fijo: BLOCKED_CH01 |
| A18 | media.uploadPrivateImage | canUploadPrivateImage | false fijo: BLOCKED_CH01 |
| A18 | media.uploadOpinImage | canUploadOpinImage | false fijo: BLOCKED_CH01 |
| A19 | install.getSnapshot | canReadInstallState | Precondición pública; binding install.getPromptEvent |
| A19 | install.prompt | canPrompt | Precondición pública; binding install.getPromptEvent; evento nativo no consumido, no instalado |

Flags adicionales, siempre false en esta versión:

| Puerto | Flags |
| --- | --- |
| profile | hasPhotoAlbum, hasPhotoLikes, hasPrivateReceivedComments |
| people | canRemoveBaulInterest |
| requests | hasExpiration, hasCompleteSentList |
| privateChat | canCreateConversation, canReactPrivately, canFavoriteConversation |
| preferences | hasPushSupabase, hasGranularPrivacyEnforcement |
| security | hasIdentityVerification, hasSessionInventory |
| safety | hasReportEvidenceUpload, canReportOpin, canCancelRequestsOnBlock |
| media | hasByteProgress, canAbortInFlight, hasPersistentMediaRefs |

No existe override force/certified/featureFlag para activar acciones bloqueadas. Levantar un bloqueo exige entrega del contrato real, cambio delimitado de esta capa por ingeniería y pruebas, además de certificación donde corresponda. Lovable oculta o deshabilita controles usando el flag exacto; no guarda un toggle local como sustituto.
<!-- END_ARCHIVED_SOURCE_07 -->


---

<a id="fuente-08"></a>

# Anexo 08 — Funciones bloqueadas

> **Límite de esta copia:** LÍMITES: motivos y contratos pendientes; la corrección D01 es posterior a esta fase.
> SHA256 origen: `8744bc7de1b21ea94f90ef48427ca5e847e0f4ed2aebffda9dc68520c4a5cb8d`.

<!-- BEGIN_ARCHIVED_SOURCE_08 -->
# Funciones bloqueadas y responsable

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

B01 CH-01: certificación remota Step2 pendiente según el informe actual. B02 CH-01: corpus/identidad/cutover OPIN. B03 CH-01/ingeniería: consentimiento de privado en servidor. B04 producto/ingeniería: rutas públicas/invitados/catálogo. Ninguno se resuelve aquí con JSX, SDK nuevo o selector alternativo.

Adicionales de ingeniería: B05 registro con metadatos/campo de rol de perfil, B06 ciclo/listas de solicitudes, B07 social/álbum/follow/save, B08 privacidad/baja, B09 recovery callback, B10 reporte/evidencia/media, B11 permisos admin/significado de verificación, B12 tema/persistencia. Leer el informe consolidado de auditoría para la evidencia histórica completa; estos IDs no son migraciones.

## Bloqueos descubiertos al contrastar servicios actuales

- Esencias.subscribeToActiveEsencias mantiene latestEsencias=[] y un prune que emite ese caché. Tras onError puede emitir [] sin consulta exitosa. El adapter no puede distinguir esa emisión de recuperación real sin cambiar el servicio protegido: watchEsencias=false con UNOBSERVABLE_READ; createEsencia conserva su contrato confirmado.
- supabaseBaulService.setLike convierte result ausente en liked=false con success=true. addBaulInterest exige liked=true y sólo confirma el agregado. setBaulInterest/remoción cerrados hasta resultado explícito fiable. obtenerMisMatches y la lectura pública de perfil también ocultan fallos o mezclan corpus, por lo que no se convierten en vacío exitoso.
- SupabaseAuthProvider.register=false puede significar email pendiente o fallo. Resultado REGISTRATION_UNCONFIRMED, sin creación/sesión/email enviados inferidos ni retry automático. No se edita el provider.
- El toggle de ThemeContext devuelve void; no se anuncia persistencia confirmada. El bridge PWA necesita el evento que hoy conserva el componente existente; no se añade un segundo listener para acceder a él.

| Callback bloqueado | Código | Motivo / entrega necesaria |
| --- | --- | --- |
| advisor.ask | UNSUPPORTED | Sin endpoint |
| auth.requestPasswordReset | BLOCKED_PRODUCT_DECISION | B09 callback sin contrato |
| auth.resetPassword | BLOCKED_PRODUCT_DECISION | B09 sesión recovery sin contrato |
| policy.saveCookies | UNSUPPORTED | Falta enforcement |
| policy.getLegalContent | BLOCKED_PRODUCT_DECISION | Textos requieren aprobación |
| ahora.watchEsencias | UNOBSERVABLE_READ | El prune del servicio puede emitir caché vacía tras error; falta procedencia de recuperación |
| ahora.loadSummary | BLOCKED_CH01 | Agregación fuentes bloqueadas |
| ahora.reactEsencia | UNSUPPORTED | No API |
| opin.load | BLOCKED_CH01 | Sin llamada al servicio |
| opin.create | BLOCKED_CH01 | Sin llamada al servicio |
| opin.edit | BLOCKED_CH01 | Sin llamada al servicio |
| opin.setStatus | BLOCKED_CH01 | Sin llamada al servicio |
| opin.remove | BLOCKED_CH01 | Sin llamada al servicio |
| opin.like | BLOCKED_CH01 | Sin llamada al servicio |
| opin.react | BLOCKED_CH01 | Sin llamada al servicio |
| opin.listComments | BLOCKED_CH01 | Sin llamada al servicio |
| opin.comment | BLOCKED_CH01 | Sin llamada al servicio |
| opin.deleteComment | BLOCKED_CH01 | Sin llamada al servicio |
| opin.save | BLOCKED_CH01 | Sin llamada al servicio |
| rooms.list | BLOCKED_CH01 | B01/B04 |
| rooms.watchMessages | BLOCKED_CH01 | B01/B04 |
| rooms.send | BLOCKED_CH01 | B01/B04 |
| rooms.retry | BLOCKED_CH01 | B01/B04 |
| rooms.react | BLOCKED_CH01 | B01/B04 |
| rooms.joinPresence | BLOCKED_CH01 | B01/B04 |
| rooms.watchPresence | BLOCKED_CH01 | B01/B04 |
| rooms.leavePresence | BLOCKED_CH01 | B01/B04 |
| privateChat.open | BLOCKED_CH01 | B01/B03 |
| privateChat.watchInbox | BLOCKED_CH01 | B01/B03 |
| privateChat.watchMessages | BLOCKED_CH01 | B01/B03 |
| privateChat.send | BLOCKED_CH01 | B01/B03 |
| privateChat.retry | BLOCKED_CH01 | B01/B03 |
| privateChat.markRead | BLOCKED_CH01 | B01/B03 |
| privateChat.setTyping | BLOCKED_CH01 | B01/B03 |
| privateChat.shareContact | BLOCKED_CH01 | B01/B03 |
| requests.list | BLOCKED_CH01 | B01/B06 |
| requests.send | BLOCKED_CH01 | B01/B06 |
| requests.accept | BLOCKED_CH01 | B01/B06 |
| requests.reject | BLOCKED_CH01 | B01/B06 |
| requests.cancel | UNSUPPORTED | No API/ciclo completo |
| requests.resend | UNSUPPORTED | No API/ciclo completo |
| requests.expire | UNSUPPORTED | No API/ciclo completo |
| people.setBaulInterest | UNOBSERVABLE_READ | quitarLike puede confirmar liked=false a partir de respuesta ausente |
| people.listMatches | UNOBSERVABLE_READ | obtenerMisMatches traga errores→[] |
| people.followPerson | UNSUPPORTED | No fachada persona |
| people.setPersonInterest | BLOCKED_PRODUCT_DECISION | Baúl != Persona sin decisión |
| profile.getPublic | UNOBSERVABLE_READ | Error/notfound ambiguo; corpus mixto |
| profile.listPhotos | UNSUPPORTED | No simular |
| profile.likePhoto | UNSUPPORTED | No simular |
| profile.sendComment | UNSUPPORTED | No simular |
| profile.listReceivedComments | UNSUPPORTED | No simular |
| profile.deleteComment | UNSUPPORTED | No simular |
| notifications.watch | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.markRead | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.markAllLoadedRead | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.remove | BLOCKED_CH01 | B01; conservar registry actual |
| preferences.updatePrivacy | UNSUPPORTED | No guardar JSON como garantía |
| preferences.enablePush | UNSUPPORTED | No guardar JSON como garantía |
| preferences.weeklyEmail | UNSUPPORTED | No guardar JSON como garantía |
| safety.listBlocked | UNOBSERVABLE_READ | Suscripción sin canal fiable de error |
| security.verifyIdentity | UNSUPPORTED | No selfie ni revocación ficticia |
| security.listSessions | UNSUPPORTED | No selfie ni revocación ficticia |
| security.revokeSession | UNSUPPORTED | No selfie ni revocación ficticia |
| account.reauthenticate | UNSUPPORTED | No fecha local ni logout como borrado |
| account.scheduleDeletion | UNSUPPORTED | No fecha local ni logout como borrado |
| account.cancelDeletion | UNSUPPORTED | No fecha local ni logout como borrado |
| account.getDeletionStatus | UNSUPPORTED | No fecha local ni logout como borrado |
| moderation.listReports | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.applyDecision | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.replyTicket | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.updateRoom | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.broadcast | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| navigation.toggleTheme | UNSUPPORTED | React toggleTheme retorna void sin acuse; falta bridge |
| media.uploadRoomImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |
| media.uploadPrivateImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |
| media.uploadOpinImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |

UNOBSERVABLE_READ describe un límite del servicio de origen y no certifica que el dato no exista. La UI muestra indisponibilidad/error claro, no una colección vacía. MISSING_DEPENDENCY describe un puerto disponible aún sin binding del host y no se soluciona dejando entrar SDK desde la vista.

Para desbloquear: propietario correspondiente entrega contrato verificable, errores observables y permisos; ingeniería actualiza este catálogo/adapter en diff separado, prueba su forma y aceptación sobre entorno autorizado. No hay switch de certificación en esta entrega. El admin/PWA/chat actuales y la maquinaria CH-01 conservan sus archivos intactos.
<!-- END_ARCHIVED_SOURCE_08 -->


---

<a id="fuente-09"></a>

# Anexo 09 — Contrato por pantalla para Lovable

> **Límite de esta copia:** HANDOFF DE VISTAS: props, callbacks, estados, intenciones y unsupported.
> SHA256 origen: `1436dc7027c5677dcc737ca8c2d445c13696afdbe7eff86163f798421afd675a`.

<!-- BEGIN_ARCHIVED_SOURCE_09 -->
# Contrato de consumo para Lovable

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Construir presentación sobre el prototipo aprobado después de recibir los bindings de ingeniería. Esta entrega no contiene pantallas. La vista recibe los props siguientes y callbacks ya ligados; no recibe services, getSession, metadata de almacenamiento o configuración de backend.

## Convención común a cada pantalla

Props: {resource:{status,data,error},capabilities,draft?}; models según tabla. El host puede proveer varios recursos independientes por sección. Carga: idle no consultado; loading sólo durante llamada real; populated con datos; conservar draft local mientras pending=true en escritura. Error: {code,message} seguro y acción de retry sólo consulta real; no fallback a fixtures ni toast de éxito. Vacío: empty únicamente tras [] confirmado; bloqueado/error/desconocido nunca significa vacío. Capabilities se releen al cambiar sesión/evento del host. No soportado: ocultar o deshabilitar el control cuyo flag sea false. Intención: callback devuelve {destination,entityId}; el router real resuelve URL, alias, guard y regreso seguro. El contrato no navega ni autoriza.

Cada fila hereda explícitamente Carga/Error/Vacío de esta convención; ninguna usa un timer para transicionar a success. En mutaciones esperar result.ok===true; el host refresca la fuente y la vista conserva draft en fallo. No generar una entidad provisional como confirmada.

| Pantalla / superficie | Props de datos | Callbacks | Capabilities | No soportado | Intención (no URL) |
| --- | --- | --- | --- | --- | --- |
| Landing / | Auth; Theme; InstallState | auth.getSnapshot; navigation.getTheme; install.getSnapshot/prompt | auth, navigation, install | Asesor IA libre | login, register, legal, chat-rooms, opin, people |
| Entrar /entrar; alias /auth | Auth; draft email/password | auth.login; auth.getSnapshot | auth.canLogin | OAuth y recordar sesión sin contrato | register, recover, ahora |
| Registro /crear-cuenta | Auth; draft con profileRole/edad/política vigente | auth.register; policy.getSnapshot | auth.canRegister; policy.canReadCommunityPolicy | Sesión automática o email enviado deducidos de false | login, legal, ahora |
| Recovery /recuperar | Auth; estado de bloqueo | auth.requestPasswordReset (bloqueado) | auth.canRequestPasswordReset=false | Envío/reset demo, callback sin conciliar | login, reset |
| Reset /restablecer; /reset-password | Estado de recovery pendiente del host | auth.resetPassword (bloqueado) | auth.canResetPassword=false | Token validado por query o sesión ficticia | login |
| Legal /legal; /legal/:slug | Política comunitaria conocida; contenido aprobado por dueño fuera de esta capa | policy.getSnapshot; policy.getLegalContent/saveCookies (bloqueados) | policy | Textos demo y cookies como enforcement | legal + slug, landing |
| Ahora /ahora | Esencia devuelta al crear; secciones no disponibles explícitas | ahora.createEsencia; loadSummary/watchEsencias (bloqueados) | ahora.canCreateEsencia; canWatchEsencias=false | Feed Esencia ambiguo, recomendaciones/contadores inventados | chat-private, requests, people, chat-rooms, opin |
| OPIN /opin | OPIN[] futuro; estado blocked | opin.load/create/edit/setStatus/remove/like/react/save (bloqueados) | opin: todos false | Feed fixture, nuevo wiring legacy, guardado local | opin-detail + id, profile + id |
| Detalle OPIN /opin/:id; /opin/new reservado | OPIN; OPINComment[] futuros | opin.listComments/comment/deleteComment (bloqueados) | opin: todos false | Comentarios embebidos o nuevo interpretado como ID | profile + id, opin |
| Chat índice /chat; /chat/salas | Room[] futuro; estado blocked | rooms.list (bloqueado) | rooms.canList=false | Ocho salas fixture abiertas por existir | chat-room + id |
| Sala /chat/salas/:id; legacy /chat/:roomId | Room, PrivateMessage-compatible render futuro; RoomPresence[]; draft | rooms.watchMessages/send/retry/react/joinPresence/watchPresence/leavePresence (bloqueados) | rooms: todos false | Bypass ChatPage/guard, nuevo heartbeat, typing público | chat-rooms, profile + id, requests |
| Privados /chat/privados; /chat/privados/:id | Conversation[]; PrivateMessage[] futuros; draft | privateChat.open/watchInbox/watchMessages/send/retry/markRead/setTyping/shareContact (bloqueados) | privateChat: todos false | Conversación sin consentimiento, receipts timers, contacto arbitrario | chat-private + id, profile + id |
| Solicitudes /chat/solicitudes; /chat/solicitudes/:id | PrivateRequest[] futuro; draft | requests.list/send/accept/reject/cancel/resend/expire (bloqueados) | requests: todos false | Lista enviada desde notificaciones, vencimiento/cancelación local | chat-private + id, profile + id |
| Personas /personas | Person[] desde tarjetas visibles Baúl; Favorite[]; Interest sólo resultado confirmado | people.listBaulCards/getFavorites/addFavorite/removeFavorite/addBaulInterest | people; canSetPersonInterest=false; canRemoveBaulInterest=false | Directorio irrestricto, online desconocido, equivalencia Persona=Baúl, follow/matches ambiguos | profile + id, requests |
| Perfil público /u/:id; /profile/:id | Profile futuro; estado lectura no verificable | profile.getPublic/listPhotos/likePhoto/sendComment (bloqueados); safety.block/report tipado si contexto válido | profile.canReadPublic=false; safety | getUserProfile privado como proyección pública; fotos/comments fixture | profile + id, requests |
| Perfil propio /perfil; /profile; /u/me | Profile; Favorite[]; Media temporal; draft edición | profile.getOwn/updateOwn/setAvatar; media.validateImage/uploadAvatar; people.getFavorites/removeFavorite | profile, media, people | Álbum, intereses de perfil no persistidos, contador fijo; enviar me a datos | own-profile, settings, profile + actorId real |
| Notificaciones /notificaciones | Notification[] futuro; estado blocked | notifications.watch/markRead/markAllLoadedRead/remove (bloqueados) | notifications: todos false | Segundo registry/listener, mark all ficticio, push por estado local | Destino de Notification.intent validado por host |
| Ajustes /ajustes; /ajustes/privacidad | Theme; Profile.visible sólo valor existente | navigation.getTheme; preferences.updatePrivacy (bloqueado) | navigation.canReadTheme; preferences.hasGranularPrivacyEnforcement=false | Audiencias, presencia oculta, comuna/comments con enforcement inventado | settings, own-profile |
| Notificaciones ajustes /ajustes/notificaciones | InstallState si aplica; bloqueos transporte | preferences.enablePush/weeklyEmail (bloqueados) | preferences: todos false | Push Supabase y email semanal simulados | settings |
| Bloqueados /ajustes/bloqueados | Block[] futuro; target puntual del contexto real | safety.listBlocked (bloqueado); safety.unblock para ID ya autorizado | safety.canReadBlocked=false; canUnblock | Lista vacía por error opaco; cancelar solicitudes al bloquear | settings, profile + id |
| Seguridad /ajustes/seguridad | ActivityVerification | security.getActivityVerification; verifyIdentity/listSessions/revokeSession (bloqueados) | security.canReadActivityVerification; hasIdentityVerification=false | Selfie, dispositivos/ubicación inventados, revocación por array | settings, recover |
| Cuenta /ajustes/cuenta | Estado unsupported | account.reauthenticate/scheduleDeletion/cancelDeletion/getDeletionStatus (bloqueados) | account: todos false | Programar 30 días, password por longitud, borrado por logout | settings |
| Cuenta eliminada /cuenta-eliminada | Sin confirmación backend disponible | account.getDeletionStatus (bloqueado) | account.canGetDeletionStatus=false | Confirmar borrado por visitar URL | landing |
| Admin /admin; tickets/cleanup existentes | Sin nuevo VM operativo; admin actual conserva responsabilidad | moderation.* (bloqueados) | moderation: todos false | Permisos por prop moderator, sanción/ticket/broadcast local | admin sólo intención; guard real pendiente del host |
| Sistema /sistema (dev-only) | Ninguna galería productiva creada | navigation.intent sólo destinos admitidos | navigation.canDescribeDestination | Publicar controles prototype/mocks | not-found |
| 404 / sección o ID inválido | Estado notfound del router real | navigation.intent | navigation.canDescribeDestination | Redirección arbitraria, datos fixture de fallback | not-found, landing |

### Carga, Error y Vacío por tipo de superficie

- Formularios auth/edición/reporte: sin estado vacío de colección; pending de escritura evita doble envío y se apaga al recibir Result. false del provider nunca produce Guardado. Registro no confirmado pide revisar correo sin afirmar que se envió.
- Colecciones Baúl/favoritos/reportes propios: usar createResourceController por consulta; [] confirmado → empty. Un error queda error hasta retry real. No combinar errores parciales de secciones como empty de toda Ahora.
- Perfil propio/política/tema: snapshot del provider único; hidratación → loading, sin usuario → gate del host, datos desconocidos → null. No leer perfil privado para llenar un perfil público bloqueado.
- OPIN/salas/privados/solicitudes/notificaciones y demás bloqueados: mostrar estado de disponibilidad, sin skeleton eterno, sin consulta ni colección vacía ficticia. Los mappers documentan formas futuras; no habilitan callbacks.
- Avatar: escoger/validar → subir con progreso indeterminado → obtener Media → setAvatar(ref) explícito → confirmar cambio. Si subir funciona y guardar falla, informar ambos resultados; no prometer borrado del objeto ni rollback.
- PWA: prompt disponible sólo por evento real; resultado dismissed no es error técnico ni instalación. installed sólo señal del host. No prompt disponible → guía aprobada del producto o ausencia del CTA.

### Catálogo de intenciones

landing, login, register, recover, reset, legal, ahora, opin, opin-detail, chat-rooms, chat-room, chat-private, requests, people, profile, own-profile, notifications, settings, admin, not-found.

legal/opin-detail/chat-room/chat-private/profile requieren entityId. Los demás no aceptan entityId. /u/me se representa como own-profile o profile con el ID real ya hidratado. Ajustes/subsecciones o requests/:id requieren resolución posterior del host; este contrato no añade un parámetro arbitrario. Una notificación no lleva un href libre de BD.

### Ejemplo de callback de presentación

```js
if (!capabilities.canUpdateOwn || pending) return;
setPending(true);
const result = await callbacks.updateOwn(draftPermitido);
setPending(false);
if (!result.ok) { showError(result.message); return; }
await callbacks.refreshOwn(); // Lectura del host sobre profile.getOwn.
showSaved();
```

refreshOwn no es un método del puerto: es composición del contenedor. No crear SocialProvider/SessionProvider, router, store de notificaciones o persistencia paralelos. La presentación conserva sólo drafts/modales/selección y estados pendientes. Los controles unsupported no se implementan con useState/localStorage para aparentar backend.
<!-- END_ARCHIVED_SOURCE_09 -->


---

<a id="fuente-10"></a>

# Anexo 10 — Informe de host bindings

> **Límite de esta copia:** KIT AISLADO: no montaje de la app ni certificación backend; resultados 264 son los de esa fase.
> SHA256 origen: `05c7ed9c8c4340f375824665e7315e55e781d2bcb1fbdd360ad37f52e0fd8307`.

<!-- BEGIN_ARCHIVED_SOURCE_10 -->
# Informe del kit de host bindings reales

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

Kit aislado, sin montar en App.jsx, rutas, providers o componentes. Su entrada carga referencias de módulos existentes y compone el contrato; la presentación recibe sólo host.ports y recursos normalizados. No se construyó UI ni se certificó el backend remoto.

## Resultado y conteos

A01–A19 clasificados en la matriz de host: **1 READY, 9 PARTIAL, 9 BLOCKED**. Por callback: **23 bindings listos condicionales, 2 parciales PWA y 76 bloqueados**; 101 callbacks del contrato permanecen presentes. Los 23 requieren el contexto/configuración/método real correspondiente. En un host sin fuente o módulo no se activa el flag. READY de binding no es certificación productiva.

El kit enlaza referencias exactas de servicios existentes, auth/política/perfil desde un solo getter canónico, lectura de tema y puente optativo del evento PWA. Preserva false/error/confirmación ausente y la versión 1.0.0. Añade lifecycle de host y ámbito único para invalidación de recursos; no escribe negocio en un store nuevo.

La dependencia exacta de cada callback listo está enumerada en CHAT2_HOST_BINDING_MATRIX.md. Los 76 callbacks cerrados y sus códigos figuran en CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md. B01–B04 siguen pendientes; la aprobación D1/D2 es local y no permite adoptar Step2 como remoto certificado.

## Archivos creados

- src/integration/chat2/createHostBindings.js
- src/integration/chat2/index.js
- src/integration/chat2/realServices.js
- src/bridges/chat2/authBridge.js
- src/bridges/chat2/pwaBridge.js
- src/bridges/chat2/themeBridge.js
- tests/chat2/integration/architecture.test.js
- tests/chat2/integration/bindings.test.js
- tests/chat2/integration/bridges.test.js
- tests/chat2/integration/fixtures.js
- tests/chat2/integration/lifecycle.test.js
- tests/chat2/integration/realServices.test.js

Documentos nuevos: CHAT2_HOST_BINDING_MATRIX.md, CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md, CHAT2_HOST_COMPOSITION_REFERENCE.md, CHAT2_LOVABLE_BINDING_HANDOFF.md y este informe. Los nombres que no empiezan CHAT2_HOST_BINDING también son entregables expresamente solicitados por el encargo.

**Archivos existentes modificados por esta tarea: 0.** Contratos/adapters/viewmodels/controllers/tests 1.0.0 y sus siete informes anteriores permanecen intactos. Tampoco se editaron servicios, providers, App, routing, config, UI, CSS, dependencias ni artefactos CH-01. No hubo instalaciones, nuevas queries/RPC, migración, red remota de prueba, commit, push, deploy o ejecución de los scripts CH-01.

## Verificación

Regresión al inicio: **146/146 PASS**, exit 0, %TEMP%/chat2-host-contract-pre.tap.

Validación final: **146/146 pruebas contractuales PASS y 118/118 pruebas de integración PASS**, ambas con exit 0; total **264/264**, sin fallos ni pruebas omitidas. Evidencia TAP externa: %TEMP%/chat2-host-contract-final.tap y %TEMP%/chat2-host-integration-final.tap. Las pruebas nuevas verifican exportaciones de módulos reales por lectura estática y ejecutan la composición con dobles inyectados; el loader se prueba con módulos controlados. No cargan el grafo browser/SDK productivo ni demuestran persistencia, RLS o flujos E2E. Ningún test llama al remoto.

Comandos:

```powershell
node --test tests/chat2/contracts/*.test.js
node --test tests/chat2/integration/*.test.js
```

Cobertura: identidad/procedencia/actor, exactitud de argumentos y confirmaciones, versión/forma pública, flags según bindings reales, failure/false/error, bloqueos sin tocar dependencia, cambios de cuenta, transiciones de mismo ID, logout con publicación React tardía, auth no observable, referencias de media antiguas, dispose con resultados pendientes, ausencia de listeners/registries/heartbeat/SDK/queries nuevos, sin filtración de metadata a presentación. Puentes PWA/tema no prometen estados nuevos.

## Integridad y concurrencia

HEAD observado: 4634076a547962c3584cf1a09f1ac8c967cacffd. Árbol ya sucio; no se atribuyen sus diffs previos a este kit. Snapshot externo previo: %TEMP%/chat2-host-binding-baseline.json, **536 archivos** en src/tests/supabase/scripts y archivos raíz relevantes, incluidos los contratos previos. Comparación a 2026-10-20T01:55:12.310Z: 3 diferencias de archivos preexistentes. MOVING_BASELINE: CH01_A52_POST_STEP2_MANIFEST.json, CH01_A52_ROLLBACK_PREVIEW.sql, CH01_A52_STEP2_PREFLIGHT_RESULTS.json

La comparación final conserva **533/536 archivos preexistentes sin cambios** y exactamente las tres diferencias concurrentes enumeradas arriba. Los seis módulos nuevos y seis archivos de pruebas están dentro del área autorizada; los cinco documentos son los entregables solicitados. No se modificó ningún archivo preexistente desde esta tarea.

La lectura del informe CH01_A5_2_D1_D2_APPROVED_RECERTIFICATION_REPORT.md conserva su conclusión: aprobaciones D1/D2 y pruebas sobre clon local; Step2 remoto=0 y gates owner B3/B4 pendientes. Su veredicto técnico no es certificación del backend para CHAT2. Se releyó la procedencia directamente afectada: el script existente captura a52_migrated con fase post_step2 sobre el clúster local 127.0.0.1; actualizar metadatos POST no transforma el ensayo en evidencia remota. Los resultados concurrentes muestran 18/18 checks, 7/7 de inyección y 32 diferencias forward-fix permitidas; no se ejecutó ese proceso desde esta tarea ni se adoptó como certificación remota. Se conserva MOVING_BASELINE sin rehacer ni restaurar trabajo ajeno.

## Gate

**PASS del kit aislado:** bindings disponibles implementados, capacidades inseguras cerradas, contrato 1.0.0 intacto, ambas suites verdes y cero archivos protegidos modificados por esta tarea.

- CHAT2_REAL_HOST_BINDING_KIT_PASS
- CHAT2_LOVABLE_BINDINGS_READY_FOR_AVAILABLE_CAPABILITIES

No se emite CH-01 PASS, RLS certified, Step2 remoto aplicado, migración Firebase completa, UI Lovable terminada ni CHAT2 production ready. PWA requiere forwarding futuro del estado privado actual y el kit entero sigue sin montar, como exige el encargo.
<!-- END_ARCHIVED_SOURCE_10 -->


---

<a id="fuente-11"></a>

# Anexo 11 — Composición del host

> **Límite de esta copia:** MONTAJE FUTURO POR INGENIERÍA: aplicar la semántica D01 al leer readiness del origen.
> SHA256 origen: `71a0db4f7980a39c48386d2ee997bfe45d142e525ec8c35fc3dc59934e8b3c3a`.

<!-- BEGIN_ARCHIVED_SOURCE_11 -->
# Composición del host CHAT2

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

Kit aislado, sin montar en App.jsx, rutas, providers o componentes. Su entrada carga referencias de módulos existentes y compone el contrato; la presentación recibe sólo host.ports y recursos normalizados. No se construyó UI ni se certificó el backend remoto.

Entrada única: createChat2HostBindings desde src/integration/chat2/index.js. Devuelve Promise<HostKit>. La carga es asíncrona porque reutiliza módulos del toolchain/browser existente; sus aliases y configuración no se ejecutan como un backend nuevo en Node. Importar el entry no ejecuta las importaciones dinámicas hasta crear el kit.

## Fuentes y ciclo de vida

```js
const host = await createChat2HostBindings({
  readAuth: () => canonicalAuthRef.current, // valor completo del useAuth existente
  readTheme: () => canonicalThemeRef.current, // valor del useTheme existente
  // Opcional. Sólo tras forwarding desde el dueño del estado PWA actual:
  readPwa: () => ({
    deferredPrompt: existingPwaRef.current.deferredPrompt,
    isInstalled: existingPwaRef.current.isInstalled,
  }),
});

// Al publicar cada transición del contexto de auth:
host.sync();
// Si un evento canónico de cambio de sesión conserva el mismo ID o fue agrupado por React:
host.sync({ sessionChanged: true });

// Sólo esta superficie se pasa a Lovable:
const callbacks = host.ports;
const own = host.createReadResource('profile.getOwn');
await own.load();
// Al desmontar el host (también si su creación async terminó después del desmontaje):
host.dispose();
```

Es pseudocódigo de montaje futuro, no código registrado en App.jsx. El dueño debe actualizar las refs desde los contextos actuales y llamar sync en cada transición, incluidas salida/entrada del mismo usuario. Se puede reenviar un evento ya observado por el sistema actual; el kit no instala otro observer de auth. sessionChanged sólo invalida recursos, jamás concede capacidades ni cambia de actor.

readAuth devuelve {user,loading:boolean,authReady:boolean,login?,register?,logout?,updateProfile?,...}. user=null en sesión cerrada; para usuario mapeado, id/uid y _authProvider provienen del provider real. El marcador se valida, no se transforma. No pasar un AuthUser de SDK sin mapear, un objeto Person del prototipo ni una sesión provista por la vista. El kit no recibe credenciales privilegiadas o tokens. readTheme devuelve el valor existente {theme,...}; readPwa, si está habilitado, devuelve el evento nativo original y el booleano de señal real. Getters son síncronos y siempre vigentes.

HostKit sólo tiene ports, sync, createReadResource y dispose. sync devuelve Result<{synchronized:true}> o fallo seguro. createReadResource y creación/disposición son APIs de composición de ingeniería, no acciones de negocio; argumentos inválidos de composición pueden lanzar ContractError. No enviar loadServices o módulos a presentación. loadServices es un seam de pruebas/embedding de ingeniería; la ruta productiva usa el loader real por defecto y no acepta un flag de certificación.

## Binding de módulos existente

| Binding | Archivo existente | Métodos enlazados |
| --- | --- | --- |
| esencias | src/services/esenciasService.js | createEsencia |
| baul | src/services/supabaseBaulService.js | obtenerTarjetasRecientes, darLike |
| favorites | src/services/supabasePrivateChatService.js | getFavorites, addToFavorites, removeFromFavorites |
| blocks | src/services/blockService.js | blockUser, unblockUser |
| reports | src/services/reportService.js | createReport, getUserReports |
| verification | src/services/verificationService.js | getUserVerificationStatus |
| media | src/services/supabaseMediaService.js | validateSupabaseImage, uploadProfilePhotoToSupabase |

Auth es dinámico sobre useAuth: login(email,password), register(userData), logout(), updateProfile(patch). Theme/PWA son getters sobre estado ya poseído por el host. El loader comparte los módulos/singletons del grafo existente; sólo copia referencias de funciones aprobadas. Importar el módulo de favoritos no registra un inbox ni llama APIs privadas: sólo se enlazan sus tres métodos de favoritos.

## Aislamiento y recursos

createReadResource admite auth.getSnapshot, policy.getSnapshot, profile.getOwn, people.listBaulCards, people.getFavorites, safety.listOwnReports, security.getActivityVerification, navigation.getTheme e install.getSnapshot. No admite mutaciones ni flujos bloqueados. Devuelve getSnapshot/subscribe/load/clear/dispose del controlador 1.0.0, con el mismo ámbito de sesión del host; options sólo puede ajustar isEmpty, no reemplazar getScope. Una instancia por consulta/argumentos; limpiar o crear otra al cambiar filtro. load concurrente comparte el pending actual.

Estados {status:idle|loading|populated|empty|error,data,error}. Sólo [] confirmado es empty por defecto. Un error de origen conserva error hasta retry real. No existe caché de negocio, listener realtime o store de persistencia nuevo. El Set de recursos sólo permite clear/dispose de controladores locales.

Las lecturas son pull: sync invalida por ciclo de sesión, no hace refetch de todas las fuentes al cambiar cualquier campo. Tras guardar perfil, el contenedor vuelve a leer perfil/auth cuando el provider canónico publique el usuario actualizado; no debe confundir true del servicio con la confirmación de que un render React ya terminó. No se agrega un observer para resolver esa sincronización de presentación.

Los cambios observados en hidratación/actor/guest y acciones login/register/logout rotan una revisión local opaca. Su alcance es invalidar resultados, no autenticar. sync limpia datos ya publicados; las comprobaciones al terminar llamadas impiden publicar respuestas de otra sesión. Si el getter de auth falla, el ámbito anterior también se invalida. Dispose es idempotente, limpia recursos y referencias de media del adapter, impide nuevas acciones e ignora respuestas pendientes. No cancela una escritura remota ni aborta Storage ya enviado; ante SESSION_CHANGED/DISPOSED, comprobar su resultado antes de reintentar.

## Tema y PWA

No se cambia ThemeContext, DOM, CSS, bootstrap ni preferencias globales. Sólo se lee el tema canónico. El puente PWA no crea evento, listener, banner, manifest, SW o localStorage. PWAInstallBanner conserva actualmente deferredPrompt/isInstalled como estado privado; sin una referencia que ese dueño publique en una fase posterior no se puede activar el puente automáticamente. Mantener flags false. Al habilitarlo, debe existir un único dueño del prompt/CTA, actualizarse la fuente cuando se consume y conservarse la misma identidad del evento. No montar dos controles de instalación sobre el mismo evento ni recrear el kit por render.

Las pruebas de prompts usan dobles de la API nativa; no son una instalación real en navegador. La confirmación accepted se mantiene separada de la señal isInstalled.
<!-- END_ARCHIVED_SOURCE_11 -->


---

<a id="fuente-12"></a>

# Anexo 12 — Matriz de bindings

> **Límite de esta copia:** FUENTES REALES: no reemplazar getters o métodos con estado del prototipo.
> SHA256 origen: `e14f5d2f7926fcf75c3a20b1c565ccb4af20430c1f085267bc007089a28901d9`.

<!-- BEGIN_ARCHIVED_SOURCE_12 -->
# Matriz A01–A19 de bindings reales

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

Kit aislado, sin montar en App.jsx, rutas, providers o componentes. Su entrada carga referencias de módulos existentes y compone el contrato; la presentación recibe sólo host.ports y recursos normalizados. No se construyó UI ni se certificó el backend remoto.

Estado del kit por adapter: READY=1, PARTIAL=9, BLOCKED=9. Son estados del binding y su alcance actual; el catálogo 1.0.0 anterior permanece intacto. A19 pasa a PARTIAL sólo en esta matriz de host porque el componente PWA actual aún no expone un getter reutilizable; no se cambia su contrato certificado.

| Adapter | Puerto | Binding host | Fuente existente leída | Alcance y razón |
| --- | --- | --- | --- | --- |
| A01 | advisor | BLOCKED | src/services/chactivoOnboardingAssistantService.js | Sin endpoint de IA pública; no enlazar guía local como IA libre. |
| A02 | auth | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Snapshot y login/register/logout desde acciones vivas de useAuth; booleano exacto. false del registro conserva REGISTRATION_UNCONFIRMED. Recovery bloqueado. |
| A03 | policy | PARTIAL | src/contexts/SupabaseAuthProvider.jsx | Aceptación/versión desde el mismo snapshot de auth; sin textos legales o enforcement de cookies inventados. |
| A04 | ahora | PARTIAL | src/services/esenciasService.js | createEsencia existente, con autor de sesión. Lectura de caché y agregación no habilitadas. |
| A05 | opin | BLOCKED | src/services/opinService.js; src/services/supabaseOpinService.js | B02; no enlace OPIN hasta resolver corpus, identidad y cutover. No persistencia legacy nueva. |
| A06 | rooms | BLOCKED | src/pages/ChatPage.jsx; src/services/supabaseChatService.js; src/services/supabasePresenceService.js | B01/B04; faltan controlador entregado y reglas aprobadas. No llamar al servicio saltándose ChatPage. |
| A07 | privateChat | BLOCKED | src/contexts/PrivateChatContext.jsx; src/services/supabasePrivateChatService.js | B01/B03; no crear hilo/enviar ni interpretar membresía como consentimiento. |
| A08 | requests | BLOCKED | src/services/supabasePrivateChatService.js | B01/B06; no inferir solicitud a partir de notificaciones ni implementar cancelación/expiración local. |
| A09 | people | PARTIAL | src/services/supabaseBaulService.js; src/services/supabasePrivateChatService.js | Lectura Baúl, agregar interés Baúl confirmado y favoritos de perfil. Persona genérica, retirar interés, matches opacos y follow siguen bloqueados. |
| A10 | profile | PARTIAL | src/contexts/SupabaseAuthProvider.jsx; src/services/userService.js | Lectura del perfil propio y updateProfile estricto; setAvatar usa referencia opaca de upload propio. Público/álbum/comentarios no habilitados. |
| A11 | notifications | BLOCKED | src/services/supabasePrivateChatService.js; src/services/systemNotificationsService.js | B01; no se llama al registry ni se crea un canal alternativo. |
| A12 | preferences | BLOCKED | src/services/supabaseProfileService.js; src/services/pushNotificationService.js | Sin garantía de privacidad granular/transporte; no convertir JSON en enforcement. |
| A13 | safety | READY | src/services/blockService.js; src/services/reportService.js | READY para bloquear/desbloquear y reportes tipados user/public-message/private-message + listado propio. No evidencia, otros targets ni cascada sobre solicitudes. |
| A14 | security | PARTIAL | src/services/verificationService.js | Lectura de actividad/conexiones; null se propaga como UNOBSERVABLE_READ, no como persona no verificada. Sin selfie/sesiones. |
| A15 | account | BLOCKED | src/contexts/SupabaseAuthProvider.jsx | Sin API de ciclo de cuenta; no reauth ni eliminación por logout. |
| A16 | moderation | BLOCKED | src/pages/AdminPage.jsx; src/services/reportService.js; src/services/ticketService.js | B11/producto; conservar admin existente sin habilitar moderator desde props. |
| A17 | navigation | PARTIAL | src/App.jsx; src/routing/authGuard.js; src/contexts/ThemeContext.jsx | Intenciones puras y lectura de ThemeContext mediante getter. No rutas/guards ni toggle/persistencia dark nuevos. |
| A18 | media | PARTIAL | src/services/supabaseMediaService.js | validateSupabaseImage y uploadProfilePhotoToSupabase existentes. Subir avatar y guardar perfil son dos confirmaciones; uploads de OPIN/chat bloqueados. |
| A19 | install | PARTIAL | src/components/ui/PWAInstallBanner.jsx; BeforeInstallPromptEvent | Puente del evento nativo listo, pero PWAInstallBanner no exporta su estado privado. Sin getter real del host, flags false; requiere forwarding posterior del propietario sin segundo listener. |

Cuenta por callback: 25 no bloqueados en el contrato; **23 bindings listos bajo las precondiciones reales** (configuración, contexto vivo y métodos presentes), **2 parciales PWA** que necesitan forwarding del evento/estado, **76 bloqueados**. Ninguno es certificación remota. Un módulo ausente reduce flags y devuelve MISSING_DEPENDENCY, nunca [] exitoso.

## Origen exacto detrás de cada callback no bloqueado

| Callback | Estado binding | Dependencia exacta | Entrada | Confirmación heredada |
| --- | --- | --- | --- | --- |
| auth.getSnapshot | READY condicional | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | ninguno | Proyección de getSession |
| auth.login | READY condicional | useAuth del SupabaseAuthProvider existente → login | {email,password} | ===true; no inferir user de snapshot anterior |
| auth.register | READY condicional | useAuth del SupabaseAuthProvider existente → register | {username,email,password,age,profileRole,comuna,communityPolicyAccepted,communityPolicyVersion} | ===true; false→REGISTRATION_UNCONFIRMED, sin retry automático |
| auth.logout | READY condicional | useAuth del SupabaseAuthProvider existente → logout | ninguno | ===true |
| policy.getSnapshot | READY condicional | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | ninguno | accepted/version desde sesión; no aceptación inventada |
| ahora.createEsencia | READY condicional | src/services/esenciasService.js → createEsencia | {body} | Objeto con id/autor/texto confirmado |
| people.listBaulCards | READY condicional | src/services/supabaseBaulService.js → obtenerTarjetasRecientes | {limit?} | Array; throws preservado; presencia desconocida |
| people.getFavorites | READY condicional | src/services/supabasePrivateChatService.js → getFavorites | ninguno | Array; binding directo sin catch vacío |
| people.addFavorite | READY condicional | src/services/supabasePrivateChatService.js → addToFavorites | {personId} | success===true |
| people.removeFavorite | READY condicional | src/services/supabasePrivateChatService.js → removeFromFavorites | {personId} | success===true |
| people.addBaulInterest | READY condicional | src/services/supabaseBaulService.js → darLike | {personId} | success===true y liked===true; no match local |
| profile.getOwn | READY condicional | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | ninguno | Proyección del usuario hidratado |
| profile.updateOwn | READY condicional | useAuth del SupabaseAuthProvider existente → updateProfile | {username?,displayName?,bio?,age?,profileRole?,comuna?} | ===true; campos desconocidos rechazados |
| profile.setAvatar | READY condicional | useAuth del SupabaseAuthProvider existente → updateProfile | {mediaRef} | ===true; referencia de avatar propia de esta sesión |
| safety.block | READY condicional | src/services/blockService.js → blockUser | {personId,reason?} | ===true |
| safety.unblock | READY condicional | src/services/blockService.js → unblockUser | {personId} | ===true |
| safety.report | READY condicional | src/services/reportService.js → createReport | {targetType,targetId,personId?,reason,details?} | UUID/id real no vacío; tres tipos soportados |
| safety.listOwnReports | READY condicional | src/services/reportService.js → getUserReports | ninguno | Array; error propagado |
| security.getActivityVerification | READY condicional | src/services/verificationService.js → getUserVerificationStatus | ninguno | Objeto; null→UNOBSERVABLE_READ |
| navigation.intent | READY condicional | Mapper de intención de navegación del contrato 1.0.0; sin router | {destination,entityId?} | Objeto de intención allowlist; no href/guard/redirect |
| navigation.getTheme | READY condicional | useTheme / ThemeContext vigente → readTheme().theme | ninguno | light/dark del ThemeContext del host |
| media.validateImage | READY condicional | src/services/supabaseMediaService.js → validateSupabaseImage | {file} | valid===true; JPG/PNG/WebP, 1..10MiB |
| media.uploadAvatar | READY condicional | src/services/supabaseMediaService.js → uploadProfilePhotoToSupabase | {file} | Metadata real, HTTPS, <=80KiB; no guardar perfil todavía |
| install.getSnapshot | PARTIAL | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled | ninguno | Evento nativo del host + isInstalled |
| install.prompt | PARTIAL | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled | ninguno | userChoice accepted/dismissed; instalado sólo señal host |

Los métodos de provider se buscan en el valor actual de useAuth, no en un closure de un render anterior. El getter de auth es la única fuente de actor, perfil propio y política. El host valida la procedencia _authProvider='supabase' de usuarios mapeados por el servicio existente; no fabrica UUID ni elige un backend alternativo.

## Evidencia actual CH-01

CH01_A5_2_D1_D2_APPROVED_RECERTIFICATION_REPORT.md declara D1/D2 aprobados, 18/18 verificaciones y recertificación local, pero también Step2 remoto=0 y gates owner B3/B4 pendientes. Se conserva B01. El ensayo no resuelve B02 (OPIN), B03 (consentimiento servidor) ni B04 (política de acceso). CHAT2 no ejecutó sus scripts ni alteró sus artefactos.
<!-- END_ARCHIVED_SOURCE_12 -->


---

<a id="fuente-13"></a>

# Anexo 13 — Capabilities reales de bindings

> **Límite de esta copia:** 23 CONDICIONALES + 2 PWA PARCIALES + 76 BLOQUEADOS: el origen readiness se normaliza según D01.
> SHA256 origen: `84f129491085bcb617380f06a74f600a7afb2ee034029489fc20e63a9adcf920`.

<!-- BEGIN_ARCHIVED_SOURCE_13 -->
# Capabilities de los bindings reales

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

El host mantiene exactamente los flags y las formas 1.0.0. Cada getCapabilities() aplica la intersección entre el contrato y la disponibilidad del binding real; un flag sólo puede restringirse, nunca levantar un bloqueo del catálogo. true significa invocable según precondiciones locales, no permiso servidor, persistencia garantizada ni certificación CH-01.

Precondiciones comunes: configuración canónica existente Supabase activa y cliente ya configurado para acciones de servicios; getter de auth síncrono/vigente, authReady=true/loading=false, identidad mapeada consistente, cuenta registrada para member, método real presente, host no disposed. Snapshot/política/perfil propio no hacen consulta y derivan exclusivamente del contexto. Login/register no inventan sesión cuando el provider no la confirma.

El guard reutiliza isSupabaseAuthEnabled y el singleton del archivo de configuración existente. No crea cliente, selector, fallback, env o configuración. Si el guard no pasa, no se importan módulos de negocio desde el loader por defecto. Un fallo de import se traduce a binding ausente; no se reemplaza por Firebase ni mocks.

| Callback | Flag 1.0.0 | Fuente / condición | Resultado sin disponibilidad |
| --- | --- | --- | --- |
| advisor.ask | canAsk | false fijo: UNSUPPORTED | UNSUPPORTED |
| auth.getSnapshot | canReadSession | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.login | canLogin | useAuth del SupabaseAuthProvider existente → login; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.register | canRegister | useAuth del SupabaseAuthProvider existente → register; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.logout | canLogout | useAuth del SupabaseAuthProvider existente → logout; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| auth.requestPasswordReset | canRequestPasswordReset | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| auth.resetPassword | canResetPassword | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| policy.getSnapshot | canReadCommunityPolicy | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | MISSING_DEPENDENCY / error explícito de sesión o validación |
| policy.saveCookies | canSaveCookies | false fijo: UNSUPPORTED | UNSUPPORTED |
| policy.getLegalContent | canReadLegalContent | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| ahora.createEsencia | canCreateEsencia | src/services/esenciasService.js → createEsencia | MISSING_DEPENDENCY / error explícito de sesión o validación |
| ahora.watchEsencias | canWatchEsencias | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| ahora.loadSummary | canLoadSummary | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| ahora.reactEsencia | canReactEsencia | false fijo: UNSUPPORTED | UNSUPPORTED |
| opin.load | canLoad | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.create | canCreate | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.edit | canEdit | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.setStatus | canSetStatus | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.remove | canRemove | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.like | canLike | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.react | canReact | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.listComments | canListComments | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.comment | canComment | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.deleteComment | canDeleteComment | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| opin.save | canSave | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.list | canList | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.send | canSend | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.retry | canRetry | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.react | canReact | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.joinPresence | canJoinPresence | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.watchPresence | canWatchPresence | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| rooms.leavePresence | canLeavePresence | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.open | canOpen | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.watchInbox | canWatchInbox | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.watchMessages | canWatchMessages | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.send | canSend | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.retry | canRetry | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.markRead | canMarkRead | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.setTyping | canSetTyping | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| privateChat.shareContact | canShareContact | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.list | canList | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.send | canSend | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.accept | canAccept | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.reject | canReject | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| requests.cancel | canCancel | false fijo: UNSUPPORTED | UNSUPPORTED |
| requests.resend | canResend | false fijo: UNSUPPORTED | UNSUPPORTED |
| requests.expire | canExpire | false fijo: UNSUPPORTED | UNSUPPORTED |
| people.listBaulCards | canReadBaulCards | src/services/supabaseBaulService.js → obtenerTarjetasRecientes | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.getFavorites | canReadFavorites | src/services/supabasePrivateChatService.js → getFavorites | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.addFavorite | canAddFavorite | src/services/supabasePrivateChatService.js → addToFavorites | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.removeFavorite | canRemoveFavorite | src/services/supabasePrivateChatService.js → removeFromFavorites | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.addBaulInterest | canAddBaulInterest | src/services/supabaseBaulService.js → darLike | MISSING_DEPENDENCY / error explícito de sesión o validación |
| people.setBaulInterest | canSetBaulInterest | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| people.listMatches | canReadMatches | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| people.followPerson | canFollowPerson | false fijo: UNSUPPORTED | UNSUPPORTED |
| people.setPersonInterest | canSetPersonInterest | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| profile.getOwn | canReadOwn | Snapshot hidratado del mismo useAuth → proyección 1.0.0 | MISSING_DEPENDENCY / error explícito de sesión o validación |
| profile.updateOwn | canUpdateOwn | useAuth del SupabaseAuthProvider existente → updateProfile; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| profile.setAvatar | canSetAvatar | useAuth del SupabaseAuthProvider existente → updateProfile; método actual + guard de configuración | MISSING_DEPENDENCY / error explícito de sesión o validación |
| profile.getPublic | canReadPublic | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| profile.listPhotos | canListPhotos | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.likePhoto | canLikePhoto | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.sendComment | canSendComment | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.listReceivedComments | canListReceivedComments | false fijo: UNSUPPORTED | UNSUPPORTED |
| profile.deleteComment | canDeleteComment | false fijo: UNSUPPORTED | UNSUPPORTED |
| notifications.watch | canWatch | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| notifications.markRead | canMarkRead | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| notifications.markAllLoadedRead | canMarkAllLoadedRead | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| notifications.remove | canRemove | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| preferences.updatePrivacy | canUpdatePrivacy | false fijo: UNSUPPORTED | UNSUPPORTED |
| preferences.enablePush | canEnablePush | false fijo: UNSUPPORTED | UNSUPPORTED |
| preferences.weeklyEmail | canWeeklyEmail | false fijo: UNSUPPORTED | UNSUPPORTED |
| safety.block | canBlock | src/services/blockService.js → blockUser | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.unblock | canUnblock | src/services/blockService.js → unblockUser | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.report | canReport | src/services/reportService.js → createReport | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.listOwnReports | canReadOwnReports | src/services/reportService.js → getUserReports | MISSING_DEPENDENCY / error explícito de sesión o validación |
| safety.listBlocked | canReadBlocked | false fijo: UNOBSERVABLE_READ | UNOBSERVABLE_READ |
| security.getActivityVerification | canReadActivityVerification | src/services/verificationService.js → getUserVerificationStatus | MISSING_DEPENDENCY / error explícito de sesión o validación |
| security.verifyIdentity | canVerifyIdentity | false fijo: UNSUPPORTED | UNSUPPORTED |
| security.listSessions | canListSessions | false fijo: UNSUPPORTED | UNSUPPORTED |
| security.revokeSession | canRevokeSession | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.reauthenticate | canReauthenticate | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.scheduleDeletion | canScheduleDeletion | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.cancelDeletion | canCancelDeletion | false fijo: UNSUPPORTED | UNSUPPORTED |
| account.getDeletionStatus | canGetDeletionStatus | false fijo: UNSUPPORTED | UNSUPPORTED |
| moderation.listReports | canListReports | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.applyDecision | canApplyDecision | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.replyTicket | canReplyTicket | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.updateRoom | canUpdateRoom | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| moderation.broadcast | canBroadcast | false fijo: BLOCKED_PRODUCT_DECISION | BLOCKED_PRODUCT_DECISION |
| navigation.intent | canDescribeDestination | Mapper de intención de navegación del contrato 1.0.0; sin router | MISSING_DEPENDENCY / error explícito de sesión o validación |
| navigation.getTheme | canReadTheme | useTheme / ThemeContext vigente → readTheme().theme | MISSING_DEPENDENCY / error explícito de sesión o validación |
| navigation.toggleTheme | canToggleTheme | false fijo: UNSUPPORTED | UNSUPPORTED |
| media.validateImage | canValidateImage | src/services/supabaseMediaService.js → validateSupabaseImage | MISSING_DEPENDENCY / error explícito de sesión o validación |
| media.uploadAvatar | canUploadAvatar | src/services/supabaseMediaService.js → uploadProfilePhotoToSupabase | MISSING_DEPENDENCY / error explícito de sesión o validación |
| media.uploadRoomImage | canUploadRoomImage | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| media.uploadPrivateImage | canUploadPrivateImage | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| media.uploadOpinImage | canUploadOpinImage | false fijo: BLOCKED_CH01 | BLOCKED_CH01 |
| install.getSnapshot | canReadInstallState | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled; requiere readPwa real; prompt además evento no consumido | MISSING_DEPENDENCY / error explícito de sesión o validación |
| install.prompt | canPrompt | Estado privado del PWAInstallBanner existente → readPwa().deferredPrompt/isInstalled; requiere readPwa real; prompt además evento no consumido | MISSING_DEPENDENCY / error explícito de sesión o validación |

Flags extra de unsupported se preservan tal cual: álbum/likes/comentarios privados de perfil, quitar interés Baúl, expiración/lista enviada completa, crear privado/reaccionar/favorito de conversación, push Supabase/privacidad granular, selfie/sesiones, evidencia de reporte/cascada de bloqueo, progreso por bytes/aborto/refs persistentes: false.

## Motivo concreto de cada callback cerrado

| Callback | Código | Motivo / entrega requerida |
| --- | --- | --- |
| advisor.ask | UNSUPPORTED | Sin endpoint |
| auth.requestPasswordReset | BLOCKED_PRODUCT_DECISION | B09 callback sin contrato |
| auth.resetPassword | BLOCKED_PRODUCT_DECISION | B09 sesión recovery sin contrato |
| policy.saveCookies | UNSUPPORTED | Falta enforcement |
| policy.getLegalContent | BLOCKED_PRODUCT_DECISION | Textos requieren aprobación |
| ahora.watchEsencias | UNOBSERVABLE_READ | El prune del servicio puede emitir caché vacía tras error; falta procedencia de recuperación |
| ahora.loadSummary | BLOCKED_CH01 | Agregación fuentes bloqueadas |
| ahora.reactEsencia | UNSUPPORTED | No API |
| opin.load | BLOCKED_CH01 | Sin llamada al servicio |
| opin.create | BLOCKED_CH01 | Sin llamada al servicio |
| opin.edit | BLOCKED_CH01 | Sin llamada al servicio |
| opin.setStatus | BLOCKED_CH01 | Sin llamada al servicio |
| opin.remove | BLOCKED_CH01 | Sin llamada al servicio |
| opin.like | BLOCKED_CH01 | Sin llamada al servicio |
| opin.react | BLOCKED_CH01 | Sin llamada al servicio |
| opin.listComments | BLOCKED_CH01 | Sin llamada al servicio |
| opin.comment | BLOCKED_CH01 | Sin llamada al servicio |
| opin.deleteComment | BLOCKED_CH01 | Sin llamada al servicio |
| opin.save | BLOCKED_CH01 | Sin llamada al servicio |
| rooms.list | BLOCKED_CH01 | B01/B04 |
| rooms.watchMessages | BLOCKED_CH01 | B01/B04 |
| rooms.send | BLOCKED_CH01 | B01/B04 |
| rooms.retry | BLOCKED_CH01 | B01/B04 |
| rooms.react | BLOCKED_CH01 | B01/B04 |
| rooms.joinPresence | BLOCKED_CH01 | B01/B04 |
| rooms.watchPresence | BLOCKED_CH01 | B01/B04 |
| rooms.leavePresence | BLOCKED_CH01 | B01/B04 |
| privateChat.open | BLOCKED_CH01 | B01/B03 |
| privateChat.watchInbox | BLOCKED_CH01 | B01/B03 |
| privateChat.watchMessages | BLOCKED_CH01 | B01/B03 |
| privateChat.send | BLOCKED_CH01 | B01/B03 |
| privateChat.retry | BLOCKED_CH01 | B01/B03 |
| privateChat.markRead | BLOCKED_CH01 | B01/B03 |
| privateChat.setTyping | BLOCKED_CH01 | B01/B03 |
| privateChat.shareContact | BLOCKED_CH01 | B01/B03 |
| requests.list | BLOCKED_CH01 | B01/B06 |
| requests.send | BLOCKED_CH01 | B01/B06 |
| requests.accept | BLOCKED_CH01 | B01/B06 |
| requests.reject | BLOCKED_CH01 | B01/B06 |
| requests.cancel | UNSUPPORTED | No API/ciclo completo |
| requests.resend | UNSUPPORTED | No API/ciclo completo |
| requests.expire | UNSUPPORTED | No API/ciclo completo |
| people.setBaulInterest | UNOBSERVABLE_READ | quitarLike puede confirmar liked=false a partir de respuesta ausente |
| people.listMatches | UNOBSERVABLE_READ | obtenerMisMatches traga errores→[] |
| people.followPerson | UNSUPPORTED | No fachada persona |
| people.setPersonInterest | BLOCKED_PRODUCT_DECISION | Baúl != Persona sin decisión |
| profile.getPublic | UNOBSERVABLE_READ | Error/notfound ambiguo; corpus mixto |
| profile.listPhotos | UNSUPPORTED | No simular |
| profile.likePhoto | UNSUPPORTED | No simular |
| profile.sendComment | UNSUPPORTED | No simular |
| profile.listReceivedComments | UNSUPPORTED | No simular |
| profile.deleteComment | UNSUPPORTED | No simular |
| notifications.watch | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.markRead | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.markAllLoadedRead | BLOCKED_CH01 | B01; conservar registry actual |
| notifications.remove | BLOCKED_CH01 | B01; conservar registry actual |
| preferences.updatePrivacy | UNSUPPORTED | No guardar JSON como garantía |
| preferences.enablePush | UNSUPPORTED | No guardar JSON como garantía |
| preferences.weeklyEmail | UNSUPPORTED | No guardar JSON como garantía |
| safety.listBlocked | UNOBSERVABLE_READ | Suscripción sin canal fiable de error |
| security.verifyIdentity | UNSUPPORTED | No selfie ni revocación ficticia |
| security.listSessions | UNSUPPORTED | No selfie ni revocación ficticia |
| security.revokeSession | UNSUPPORTED | No selfie ni revocación ficticia |
| account.reauthenticate | UNSUPPORTED | No fecha local ni logout como borrado |
| account.scheduleDeletion | UNSUPPORTED | No fecha local ni logout como borrado |
| account.cancelDeletion | UNSUPPORTED | No fecha local ni logout como borrado |
| account.getDeletionStatus | UNSUPPORTED | No fecha local ni logout como borrado |
| moderation.listReports | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.applyDecision | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.replyTicket | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.updateRoom | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| moderation.broadcast | BLOCKED_PRODUCT_DECISION | B11; admin actual intacto |
| navigation.toggleTheme | UNSUPPORTED | React toggleTheme retorna void sin acuse; falta bridge |
| media.uploadRoomImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |
| media.uploadPrivateImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |
| media.uploadOpinImage | BLOCKED_CH01 | No orphan uploads hacia flujos bloqueados |


Particularidades:

- profile.canSetAvatar también exige el binding real de subida: no se anuncia si no hay manera aprobada de producir una referencia propia. Subir no guarda perfil automáticamente.
- readTheme ausente o estado diferente de light/dark → canReadTheme=false. canToggleTheme=false siempre; persistsDarkOnReload=false heredado.
- readPwa ausente o isInstalled desconocido → canReadInstallState/canPrompt=false. deferredPrompt=null con señal real de instalación permite leer estado, pero no solicitar prompt. userChoice=accepted no significa installed=true.
- Cierre/cambio de cuenta limpia recursos; durante transición de auth las acciones de miembro permanecen false. Un logout confirmado con render antiguo queda hydrating hasta publicación canónica, sin volver a mostrar el usuario previo.
- No hay parámetro force/certified ni lectura de informes CH-01 para habilitar funciones. Una modificación de backend requiere otro encargo y validación explícita.
<!-- END_ARCHIVED_SOURCE_13 -->


---

<a id="fuente-14"></a>

# Anexo 14 — Entrega de bindings a Lovable

> **Límite de esta copia:** ENTREGA: no implica envío efectivo a Lovable, montaje o interfaz construida.
> SHA256 origen: `a3b3bcaf3dcb2a76bbcdc5954d257d4b1a0321221d724859b7bf2a575007c059`.

<!-- BEGIN_ARCHIVED_SOURCE_14 -->
# Entrega de bindings para Lovable

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

Consumir contrato 1.0.0 de la entrega anterior, ahora a través de host.ports preparado por ingeniería. El kit todavía no está montado en la app y el frontend visual sigue pendiente de Lovable.

La presentación recibe datos normalizados, callbacks ya ligados y capabilities. No recibe readAuth, loadServices, módulos, configuración, SDK, tokens, nombres de tablas/RPC o metadata de almacenamiento. No importar servicios desde un componente para suplir un flag false.

Funciones con binding disponible: sesión/política, login/registro/logout según sus resultados reales, perfil propio/edición permitida, avatar, favoritos de perfil, tarjetas/interés Baúl confirmado, bloqueo/desbloqueo, reportes de usuario/mensaje público/privado y lectura propia de reportes, lectura de actividad y tema. Navegación devuelve una intención: el router actual sigue siendo autoridad. La creación de Esencia está enlazada; su lectura y agregación no.

OPIN, salas/presencia, privados/solicitudes, inbox de notificaciones, privacidad prometida sin enforcement, ciclo de cuenta, nuevos permisos admin y funciones unsupported conservan sus flags false. El puente PWA sólo se habilita cuando el host entrega el evento/estado reales; no deducir disponibilidad del hecho de tener un wrapper.

Ejemplo de consumo de vista:

```js
const flags = callbacks.profile.getCapabilities();
if (!flags.canUpdateOwn || pending) return;
setPending(true);
const result = await callbacks.profile.updateOwn(draftPermitido);
setPending(false);
if (!result.ok) { showError(result.message); return; }
await ownResource.load();
showSaved();
```

Resultado de acción sigue siendo {ok:true,data} o {ok:false,code,message}. false/{error}/undefined del origen nunca produce éxito. REGISTRATION_UNCONFIRMED no afirma email enviado o cuenta fallida; revisar correo y no reintentar automáticamente. Un avatar subido no confirma que el perfil se guardó: llamar setAvatar con su ref efímera y esperar la segunda confirmación. No persistir la URL firmada o el handle como ID de negocio.

Read resources conservan idle/loading/populated/empty/error; mantener drafts tras error. Un cambio de sesión limpia los recursos que provee el host. La vista debe retirar datos privados renderizados al cambiar scope/desmontar y no conservar copias de personas o conversaciones en un store paralelo. Un callback de reporte y uno de bloqueo son dos operaciones y pueden tener resultados distintos.

No recrear proveedores, router, store de notificaciones, heartbeat o listeners. Tema sólo lectura en este kit; no prometer dark persistente. PWA accepted no significa instalada. activity verification no significa identidad/selfie. Interés Baúl, favorito de perfil y follow/save son acciones distintas.

El detalle por pantalla, props, loading/error/vacío, acciones unsupported e intenciones permanece en [CHAT2_LOVABLE_CALLBACK_CONTRACT.md](CHAT2_LOVABLE_CALLBACK_CONTRACT.md), sin ediciones. Las formas de datos permanecen en [CHAT2_VIEW_MODEL_REFERENCE.md](CHAT2_VIEW_MODEL_REFERENCE.md). Leer además [matriz de bindings](CHAT2_HOST_BINDING_MATRIX.md) y [capabilities reales](CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md).

Antes del montaje, ingeniería publica los getters del host, entrega los contenedores con lifecycle correcto y resuelve contratos pendientes con sus dueños. Esta entrega no declara CHAT2 listo para producción ni modifica guards/SEO/rutas.
<!-- END_ARCHIVED_SOURCE_14 -->


---

<a id="fuente-15"></a>

# Anexo 15 — Certificación runtime actualizada

> **Límite de esta copia:** PASS ACOTADO DEL SEAM: no UI, E2E ni pruebas remotas.
> SHA256 origen: `e6a9b744e21579bee9f1e52d79b650e17390b5e14abbad635a9727add993f601`.

<!-- BEGIN_ARCHIVED_SOURCE_15 -->
# Certificación runtime del grafo real CHAT2

**Estado actual: CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS**, después de corregir D01 en el bridge y repetir la prueba con provider/SDK reales. Contrato público 1.0.0 preservado.

La captura anterior de esta fase detectó D01 y terminó BLOCKED. Esta recertificación sustituye ese veredicto: el provider sigue intacto y CHAT2 ahora distingue finalización de inicialización de existencia de usuario. Detalle de cambios, matrices y evidencia en [CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md](CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md).

## Resultado decisivo

El mismo SupabaseAuthProvider real, tras INITIAL_SESSION(null), publica user=null, loading=false y authReady=false. El bridge deriva readiness de loading=false; auth.getSnapshot muestra signed-out, loading=false y user=null; canLogin y canRegister son true con configuración/métodos presentes. Campos vacíos producen INVALID_INPUT, sin login remoto ni sustitución de los métodos del provider. Durante loading=true se conserva hydrating y los controles quedan bloqueados.

Fuente de la corrección: src/bridges/chat2/authBridge.js. Si existe loading booleano se usa !loading; sólo cuando loading falta se acepta el fallback authReady booleano explícito. Identidad, procedencia, ámbito, transiciones y protecciones de logout se conservan; no hay provider/store/listener adicional.

## Grafo real y exports

Se reutiliza Vite 4 con ssrLoadModule, alias @ y JSX reales. Se carga el grafo de configuración/servicios sin reemplazar sus módulos y el grafo del provider real. Los siete loaders de negocio y sus 13 exports consumidos resuelven:

| Módulo existente | Exports consumidos |
| --- | --- |
| src/config/supabase.js | supabase, isSupabaseAuthEnabled |
| src/services/esenciasService.js | createEsencia |
| src/services/supabaseBaulService.js | obtenerTarjetasRecientes, darLike |
| src/services/supabasePrivateChatService.js | getFavorites, addToFavorites, removeFromFavorites |
| src/services/blockService.js | blockUser, unblockUser |
| src/services/reportService.js | createReport, getUserReports |
| src/services/verificationService.js | getUserVerificationStatus |
| src/services/supabaseMediaService.js | validateSupabaseImage, uploadProfilePhotoToSupabase |

Se verifican namespaces reutilizados y cero incrementos de listeners/intervalos/escrituras de almacenamiento al importar los siete módulos después de inicializar el singleton SDK. Instancias de host y sync repetidos no añaden listeners/heartbeats.

## Pruebas de composición y ciclo de vida

Los 23 callbacks condicionales resuelven y sus flags son true bajo dependencias presentes y snapshots controlados de miembros, creados con el mapper real. Eso no prueba éxito remoto de cada operación. La matriz individual de los 23 está en el informe D01 enlazado.

Se comprueban: hidratación y signed-out reales, misma identidad con cambios de campos, cambio de actor, evento canónico de sesión del mismo ID, logout real con sesión SDK vacía, limpieza de recursos, dispose y resultados asíncronos anteriores que no pueden publicarse. Los miembros usados en estas pruebas de scope son sintéticos; no se crearon cuentas ni sesiones SDK autenticadas. El getter sigue siendo la única fuente de actor de cada host.

getFavorites real falla de forma segura sin una sesión SDK, sin convertir el fallo en []. updateProfile real con el provider sin usuario retorna false y CHAT2 devuelve NOT_CONFIRMED. Las proyecciones públicas comprobadas no exponen SDK, metadata de almacenamiento, email, teléfono, rol o identificadores internos de sesión. Los casos undefined/error/REGISTRATION_UNCONFIRMED, upload separado de setAvatar y reporte separado de bloqueo permanecen cubiertos por la suite de integración con dependencias controladas.

Los 76 callbacks bloqueados se ejecutaron contra el factory del grafo real con auth inválida: conservan su código de bloqueo y capabilities false antes de acceder a dependencias. B01-B04 siguen BLOCKED en el kit; no se adoptan resultados de CH-01 como certificación remota.

## PWA parcial

install.getSnapshot e install.prompt siguen PARTIAL. El propietario PWAInstallBanner conserva deferredPrompt/isInstalled en estado privado y no expone forwarding seguro hacia readPwa. Sin ese getter los dos flags permanecen false. No se simula beforeinstallprompt, no se añaden listeners/manifest/service worker y accepted no se interpreta como instalada. Esta limitación no bloquea el PASS acotado de D01/runtime.

## Verificación

| Suite | Resultado |
| --- | --- |
| node --test tests/chat2/contracts/*.test.js | 146/146 PASS |
| node --test tests/chat2/integration/*.test.js | 133/133 PASS |
| node --test tests/chat2/runtime/*.test.mjs | 16/16 PASS |
| Total | 295/295 PASS; 0 fallos y 0 omitidas |

Las tres ejecuciones terminaron con exit 0. TAP externo: %TEMP%/chat2-d01-contract.tap, %TEMP%/chat2-d01-integration.tap y %TEMP%/chat2-d01-runtime.tap. La prueba decisiva ya exige signed-out funcional, no la reproducción del defecto.

Build de producto no ejecutado: su plugin existente sobrescribe public/version.json. No se cambió configuración para forzar un build. No se montó App, router, frontend visual o infraestructura CHAT2 en producto.

## Límites e integridad

El runtime es Node/Vite SSR con URL sintética, clave sin credenciales, Firebase sin configurar y DEV=false. Usa almacenamiento efímero vacío y red denegada; no lee .env/sesiones del usuario. La sonda de provider es una ejecución de su función/efecto con dispatcher de hooks, no un renderer DOM ni una prueba de reconciliación React. El resultado no certifica un navegador real, todas las configuraciones ni operaciones remotas.

Solicitudes remotas intentadas=0; mutaciones remotas=0. No login remoto ni creación de cuentas/contenido/media/notificaciones/reportes/bloqueos. Provider, servicios, configuración, contratos/adapters/modelos y CH-01 sin cambios. El único código de producto editado es el bridge autorizado. La lista exacta de cuatro archivos existentes editados y dos nuevos, los hashes del provider y la baseline de 649 archivos figuran en el informe D01. Sin instalaciones, commit, push o deploy.

## Gates

CHAT2_D01_AUTH_READY_SEMANTICS_FIXED

CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS

CHAT2_HOST_SEAM_RUNTIME_CERTIFIED

PASS exclusivamente del seam aislado con sus límites y capacidades disponibles. B01-B04 permanecen cerrados. Este documento no certifica producción, backend/RLS, migración Firebase ni frontend Lovable terminado.
<!-- END_ARCHIVED_SOURCE_15 -->


---

<a id="fuente-16"></a>

# Anexo 16 — Corrección D01 y recertificación

> **Límite de esta copia:** ESTADO D01 VIGENTE EN ESTA RECUPERACIÓN: corregido; 295 PASS históricos con límites explícitos.
> SHA256 origen: `a65570e42829ea4c98deeb49853ffb9f97fa367c73ca0aa35e2fe7a14e46afe0`.

<!-- BEGIN_ARCHIVED_SOURCE_16 -->
# D01: corrección de readiness y recertificación runtime

**D01 corregido en el bridge CHAT2. Certificación del seam: PASS dentro del runtime aislado descrito aquí.**

Contrato público **1.0.0** intacto. El provider original, servicios, SDK, rutas y configuración permanecen sin cambios. No se montó CHAT2 ni se construyó interfaz. Evidencia: 19-10-2026 America/Santiago / 20-10-2026 UTC; HEAD `4634076a547962c3584cf1a09f1ac8c967cacffd` más árbol local preexistente.

## Causa y corrección

`SupabaseAuthProvider` usa `authReady` para indicar que existe un usuario. CHAT2 lo interpretaba como finalización de la resolución inicial de sesión. Después de `INITIAL_SESSION(null)`, el provider ya había terminado (`loading=false`) pero CHAT2 se quedaba en `hydrating` y bloqueaba login/registro.

La única modificación de código de producto está en `src/bridges/chat2/authBridge.js`. Al leer la fuente canónica:

1. Si `loading` es booleano, el bridge deriva `authReady = !loading`.
2. Si `loading` está ausente/undefined en una fuente controlada, sólo acepta un `authReady` explícitamente booleano; deriva `loading = !authReady`.
3. `loading` null/texto y fuentes sin señal explícita fallan cerradas. Se mantienen la validación del usuario y su procedencia Supabase.
4. La identidad continúa derivándose exclusivamente de `source.user`; readiness no crea un usuario ni concede permisos de miembro.

Es una proyección al leer el contexto, sin nuevo store, provider, listener, flag persistido o timer. Las transiciones internas de login/logout y la espera de publicación canónica tras logout conservan sus bloqueos. La huella de sesión usa readiness normalizado; un cambio aislado del flag legacy con el mismo usuario y loading=false no invalida recursos innecesariamente.

| Fuente | Antes en CHAT2 | Después en CHAT2 |
| --- | --- | --- |
| loading=true | Hidratando | Hidratando; login/registro false |
| loading=false, user=null, authReady=false | Hidratando; AUTH_PENDING | `signed-out`, loading=false; login/registro true si sus dependencias existen |
| loading=false, usuario canónico | Dependía del flag legacy | `member`/`guest` según el usuario real; no se infiere identidad desde readiness |
| Logout publicado: loading=false, user=null | Podía quedar hidratando | `signed-out`; login/registro vuelven a habilitarse |
| Sin loading ni authReady booleano | Error seguro | Error seguro |
| Sin loading, authReady booleano controlado | Rechazado por falta de loading | Fallback explícito y seguro; false sigue pendiente |

No se modificaron `src/adapters/chat2/ports.js`, modelos, catálogo, callbacks, capabilities API, Result o versión. Cambió la normalización del origen, no las formas públicas.

## Prueba decisiva con provider y SDK reales

Se mantiene la misma ruta que reprodujo D01: Vite SSR carga `src/contexts/SupabaseAuthProvider.jsx`; `providerProbe.mjs` ejecuta esa función y su efecto de sesión usando el SDK real de Supabase, almacenamiento efímero vacío y red denegada. No se sustituyen métodos del provider ni el SDK por dobles en esta prueba.

| Observación tras INITIAL_SESSION(null) | Resultado |
| --- | --- |
| Provider original | user=null, loading=false, authReady=false |
| Métodos login y register del provider | Funciones reales presentes |
| CHAT2 auth.getSnapshot | ok=true; state=`signed-out`; loading=false; user=null |
| canLogin / canRegister | true / true |
| Intentos con campos vacíos | INVALID_INPUT, ya no AUTH_PENDING; sin enviar credenciales al SDK |
| Solicitudes de red | 0 |

La prueba comprueba disponibilidad y validación local; no realiza login remoto ni crea cuentas. La sonda usa un dispatcher de hooks de React 18 y no un renderer DOM. No certifica reconciliación React, UI o una sesión remota autenticada.

## Continuación del runtime

El harness existente carga los módulos reales con `ssrLoadModule`: `supabase.js`, `esenciasService.js`, `supabaseBaulService.js`, `supabasePrivateChatService.js`, `blockService.js`, `reportService.js`, `verificationService.js` y `supabaseMediaService.js`. Se comprueban los 13 exports consumidos, reutilización de namespaces y ausencia de nuevos listeners/intervalos/escrituras de almacenamiento al importar los siete módulos de servicio después de inicializar el SDK.

Configuración exclusivamente de prueba: URL sintética `https://chat2-runtime.invalid`, clave sin credenciales, Firebase sin configurar, DEV=false y almacenamiento en memoria. No se leen .env ni sesiones reales. El resultado no cubre otros perfiles de configuración ni el navegador productivo.

Las pruebas restantes se retomaron después de D01:

- Los 23 callbacks condicionales tienen flags true cuando el grafo, métodos del provider y getters controlados necesarios están presentes. Esto prueba resolución y gating; no ejecuta las mutaciones remotas.
- Los 76 callbacks bloqueados devuelven su código exacto incluso con la fuente auth temporalmente inválida; no llegan al backend.
- La identidad se proyecta con `mapSupabaseProfileToAppUser` real. Los snapshots de miembros usados para ciclo de sesión son sintéticos, no cuentas ni sesiones SDK creadas para el ensayo.
- Se comprueban hidratación, actualización del mismo usuario, cambio de actor, evento canónico de sesión con el mismo ID, logout, dispose y resultados asíncronos tardíos. Recursos publicados y observadores reciben la limpieza de scope; resultados viejos no se publican.
- Se ejecuta el logout real del provider con sesión SDK vacía: no necesita llamada remota. Al publicar el valor real del provider, CHAT2 queda signed-out y recupera login/registro.
- `getFavorites` real rechaza un actor controlado sin sesión SDK como error seguro; no produce un vacío exitoso ni solicita red. `updateProfile` real con el provider sin usuario devuelve false y CHAT2 lo conserva como NOT_CONFIRMED.
- Las proyecciones públicas y capabilities no exponen email, teléfono, rol, marcador de procedencia, sesión, SDK, módulos ni bucket/path. Validación de imagen e intención/tema se ejercen sin persistencia.
- Múltiples hosts y sync repetido reutilizan los módulos sin sumar listeners/heartbeat. Configuración real ausente deja capabilities dependientes false y MISSING_DEPENDENCY.

Las pruebas de integración complementan los casos false/undefined/{error}, REGISTRATION_UNCONFIRMED, upload/setAvatar como dos confirmaciones y reporte/bloqueo independientes mediante dependencias controladas. No se presentan esos casos como operaciones remotas ejecutadas.

## Matriz de 23 bindings condicionales

Todos resuelven en el escenario controlado con dependencias presentes. Una capability no garantiza éxito del servidor; la ausencia de una fuente/configuración sigue deshabilitándola.

| Callback | Origen exacto | Evidencia y límite |
| --- | --- | --- |
| auth.getSnapshot | getter canónico → bridge → mapper | Signed-out real corregido; member en snapshot controlado |
| auth.login | SupabaseAuthProvider.login | Método real y flag disponibles tras INITIAL_SESSION(null); sin login remoto |
| auth.register | SupabaseAuthProvider.register | Método real y flag disponibles; sin creación de cuenta |
| auth.logout | SupabaseAuthProvider.logout | Ejecutado con sesión SDK vacía; publicación signed-out comprobada |
| policy.getSnapshot | mismo getter canónico | Proyección sin identidad ni consentimiento inventados |
| ahora.createEsencia | esenciasService.createEsencia | Export y flag resueltos; no se crea contenido |
| people.listBaulCards | supabaseBaulService.obtenerTarjetasRecientes | Export y flag resueltos; no se consulta remoto |
| people.getFavorites | supabasePrivateChatService.getFavorites | Export/flag; rechazo seguro sin sesión SDK |
| people.addFavorite | supabasePrivateChatService.addToFavorites | Export/flag; mutación no ejecutada |
| people.removeFavorite | supabasePrivateChatService.removeFromFavorites | Export/flag; mutación no ejecutada |
| people.addBaulInterest | supabaseBaulService.darLike | Export/flag; mutación no ejecutada |
| profile.getOwn | mismo getter canónico | Proyección real con snapshots controlados; pruebas de scope |
| profile.updateOwn | SupabaseAuthProvider.updateProfile | Método/flag; false real propagado sin usuario en provider |
| profile.setAvatar | SupabaseAuthProvider.updateProfile | Método/flag; dos confirmaciones preservadas en regresión |
| safety.block | blockService.blockUser | Export/flag; mutación no ejecutada |
| safety.unblock | blockService.unblockUser | Export/flag; mutación no ejecutada |
| safety.report | reportService.createReport | Export/flag; mutación no ejecutada |
| safety.listOwnReports | reportService.getUserReports | Export/flag; no se consulta remoto |
| security.getActivityVerification | verificationService.getUserVerificationStatus | Export/flag; no se consulta remoto ni se afirma identidad |
| navigation.intent | mapper puro de ports | Resultado comprobado sin router |
| navigation.getTheme | getter de tema controlado | Lectura comprobada; no se monta ThemeContext ni cambia tema global |
| media.validateImage | supabaseMediaService.validateSupabaseImage | Función real ejecutada sin upload/compresión |
| media.uploadAvatar | supabaseMediaService.uploadProfilePhotoToSupabase | Export/flag; ninguna subida real |

Los **dos PWA siguen PARTIAL** (`install.getSnapshot`, `install.prompt`): `PWAInstallBanner` no expone fuera de su instancia los estados privados `deferredPrompt` e `isInstalled`. Falta forwarding del propietario hacia `readPwa`. Sin esa fuente los flags permanecen false; no se inventa beforeinstallprompt, no se agregan listeners y accepted no equivale a instalada. Esta limitación no bloquea el PASS acotado de D01/runtime.

## Pruebas

| Suite | Resultado final |
| --- | --- |
| node --test tests/chat2/contracts/*.test.js | **146/146 PASS**, exit 0 |
| node --test tests/chat2/integration/*.test.js | **133/133 PASS**, exit 0; 15 casos dirigidos nuevos |
| node --test tests/chat2/runtime/*.test.mjs | **16/16 PASS**, exit 0; 4 pruebas raíz y 12 subpruebas |
| Total | **295/295 PASS**, 0 fallos, 0 omitidas |

Evidencia externa: `%TEMP%/chat2-d01-contract.tap`, `%TEMP%/chat2-d01-integration.tap`, `%TEMP%/chat2-d01-runtime.tap`. La reproducción anterior ahora exige el comportamiento corregido, no espera el defecto.

No se repitió el build de la app: el plugin existente escribe `public/version.json`, fuera de este alcance. No se instaló nada ni se alteró configuración para obtener un PASS. La certificación procede del grafo real cargado por Vite y las pruebas indicadas, no de un build productivo o prueba E2E.

## Archivos e integridad

Existentes modificados, todos expresamente autorizados:

- `src/bridges/chat2/authBridge.js`: normalización de readiness.
- `tests/chat2/integration/lifecycle.test.js`: el caso de hidratación sin loading usa el fallback explícito; loading=false no se trata como pendiente por un authReady legacy false.
- `tests/chat2/runtime/realGraph.test.mjs`: aserción D01 corregida y continuación del runtime.
- `CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION.md`: estado y evidencia actualizados.

Nuevos:

- `tests/chat2/integration/authReady.test.js`.
- `CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md`.

**Provider existente modificado: 0. Archivos protegidos modificados: 0.** SHA256 del provider antes/después: `87a15c82e2db960ac291ad3c7f2c114053465d6445bf4f6139085d9ce24246f6`. No se editaron scripts del harness, contratos, adapters, viewmodels, controllers, factory, servicios, routing, config, dependencias ni CH-01.

Baseline externa de esta fase: `%TEMP%/chat2-d01-baseline.json`, 649 archivos. Comprobación final a `2026-10-20T02:25:45.939441+00:00`: **645 archivos intactos, exactamente 4 cambios existentes autorizados y 2 nuevos autorizados; 0 cambios inesperados**. No se observaron cambios concurrentes de CH-01 ni cambios de dependencias importadas durante esta fase. Los hashes y la comparación quedan en `%TEMP%/chat2-d01-integrity.json`; esta observación no certifica cambios posteriores ni backend remoto.

**Solicitudes remotas intentadas: 0. Mutaciones remotas: 0.** No login remoto, cuentas, mensajes, OPIN, Esencias, uploads, reportes, bloqueos o notificaciones reales; sin commit, push, deploy ni montaje en producto.

## Bloqueos conservados y veredicto

| Gate | Estado |
| --- | --- |
| D01 | FIXED en el bridge; evidencia real INITIAL_SESSION(null) |
| B01 | BLOCKED en CHAT2; Step2 remoto no certificado por esta tarea |
| B02 | BLOCKED; corpus/cutover OPIN |
| B03 | BLOCKED; garantía servidor de consentimiento privado |
| B04 | BLOCKED; política de rutas/público/guests/catálogo |

`CHAT2_D01_AUTH_READY_SEMANTICS_FIXED`

`CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS`

`CHAT2_HOST_SEAM_RUNTIME_CERTIFIED`

Estos gates certifican el seam aislado y sus capacidades disponibles bajo los límites descritos; no certifican producción, RLS, backend, migración Firebase ni UI Lovable.
<!-- END_ARCHIVED_SOURCE_16 -->


---

<a id="fuente-17"></a>

# Anexo 17 — CH-01 F1: binding de autorización a artefactos

> **Límite de esta copia:** ARCHIVO DEL FRENTE CH-01: contiene plantilla/frase y comandos históricos. NO es una autorización recibida ni una instrucción para ejecutarlos. Su estado declara authorization_received=false.
> SHA256 origen: `cad562b39a700c2be1709ab43d83812e7d72312c25bc1a08c310e45e8feccd21`.

<!-- BEGIN_ARCHIVED_SOURCE_17 -->
# CH-01 A5.2 — F1: BINDING DE AUTORIZACIÓN A CINCO ARTEFACTOS

```
modo:                 PREPARE_ONLY
ventana ejecutada:    NO
mutaciones remotas:   0
freeze activo:        NO
apply / rollback:     0 / 0
deploy/commit/push:   0 / 0 / 0
```

**Veredicto:** `READY_FOR_REFRESHED_CONTIGUOUS_WINDOW_AUTHORIZATION`

**Evidencia:** `CH01_A52_WINDOW_PREFLIGHT_REPORT.json` (generado por `--preflight-only`)

---

## 1. Hashes de los cinco artefactos (verificados antes de cualquier mutación)

| # | Artefacto | SHA-256 esperado = calculado | OK |
|---|---|---|---|
| HASH-01 | Migración `202608270040_ch01_legacy_schema_reconciliation.sql` | `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` | ✅ |
| HASH-02 | Rollback `CH01_A52_ROLLBACK_PREVIEW.sql` | `58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428` | ✅ |
| HASH-03 | Post manifest `CH01_A52_POST_STEP2_MANIFEST.json` | `CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C` | ✅ |
| HASH-04 | Freeze `a52_freeze.sql` | `7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC` | ✅ |
| HASH-05 | Restore `a52_restore.sql` | `EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54` | ✅ |

`partial_match_allowed: false` · `timing: BEFORE_FIRST_REMOTE_MUTATION` · `mismatch_action: STOP`.

Además, el **snapshot ACL certificado** (`a52_freeze_snapshot.json`) se compara en caliente con
`--check`: `identical=true` (912 grants de tabla · 40 de función · 7 de schema). Si cambia, STOP.

---

## 2. Fresh state gate

| Requisito | Observado |
|---|---|
| `pre_state_diff` | **0** (10/10 secciones delta) |
| `freeze_active` | **false** (`--verify` exit 6) |
| `stale_marker_present` | **false** |
| `step2_applied` | **false** (`receipts=false`, `canonical_fn=false`, `deleted_at=false`) |
| `unexpected_active_writers` | **0** en 3 muestras (`active_writers=0`, `long_tx=0`) |

---

## 3. Default ACL fidelity gate (F1)

Comparación exacta contra `pg_default_acl` (owner `postgres`, schema `public`): **48/48**.

| objtype | roles | privilegios |
|---|---|---|
| `r` (tables) | `postgres`, `anon`, `authenticated`, `service_role` | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| `f` (functions) | los 4 | EXECUTE |
| `S` (sequences) | los 4 | USAGE, SELECT, UPDATE |

Cero extras y cero faltantes; cualquier desviación detiene la ventana (`DEFAULT_ACL_MISMATCH`).

---

## 4. Cambios del runner para esta vinculación

| Cambio | Efecto |
|---|---|
| Verificación de **5 hashes** al inicio | aborta antes de la primera mutación |
| Eliminada la regeneración (`--snapshot`) de la ventana | los artefactos certificados no se reescriben; se usa `--check` |
| Gate `--check` contra `a52_freeze_snapshot.json` | detecta drift de ACL desde la certificación |
| Gate `STEP2_ALREADY_APPLIED` | evita doble aplicación |
| Gate `DEFAULT_ACL_MISMATCH` | fija la fidelidad F1 en runtime |
| 3 muestras de writers (9 s) | cumple `writer_sampling.require_at_least: 3` |
| `--preflight-only` | ejecuta todos los gates sin mutar y emite informe |

---

## 5. Estado de la autorización

`authorization_received: false`. La recepción de este YAML **no** autoriza.

Frase requerida (sustituye cualquier anterior):

```
AUTORIZO CH-01 A5.2 — CONTIGUOUS WINDOW A
project_ref=uvggszuvxdrdbaaedqyr
migration_sha256=6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6
rollback_sha256=58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428
post_manifest_sha256=CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C
freeze_sha256=7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC
restore_sha256=EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54
mode=full-freeze window=15m deadline=8m single_file_psql=true
```

Con esa frase: `node scripts/ch01-a52-prod-window.mjs` (una sola ejecución).

---

## 6. Contadores de boundary

| Acción | Conteo |
|---|---|
| Mutaciones remotas | **0** |
| Freeze | **0** |
| Apply / rollback | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |
| Escrituras de artefactos tras la certificación | **0** |

Los únicos accesos remotos fueron lecturas: identidad, captura de catálogo, `pg_default_acl`,
`pg_stat_activity`.
<!-- END_ARCHIVED_SOURCE_17 -->


---

<a id="fuente-18"></a>

# Anexo 18 — CH-01 actualización F1

> **Límite de esta copia:** HISTORIA F1: el binding posterior de cinco hashes prevalece sobre la plantilla de dos hashes de este documento. NO ejecutar comandos por leer esta copia.
> SHA256 origen: `f9e127a129ce6894f075bf457295e4895b1e1599404f96376048890707b3c7ff`.

<!-- BEGIN_ARCHIVED_SOURCE_18 -->
# CH-01 A5.2 — ACTUALIZACIÓN DE ARTEFACTOS Y AUTORIZACIÓN (F1)

```
ventana contigua:   NO EJECUTADA
mutaciones remotas: 0
freeze activo:      NO (verify exit 6 · marker ausente)
apply / rollback:   0 / 0
```

**Motivo:** hallazgo de fidelidad `F1` que invalidaba el snapshot post y el rollback
previamente autorizados. Corregido y recertificado localmente.

---

## 1. Hallazgo F1 — default ACL de producción no reproducida en el clon

Producción (`pg_default_acl`, rol `postgres`, schema `public`):

```
TABLES    → postgres, anon, authenticated, service_role = arwdDxtm
FUNCTIONS → postgres, anon, authenticated, service_role = X
SEQUENCES → postgres, anon, authenticated, service_role = rwU
```

El clon de ensayo **no** reproducía esos defaults. Consecuencias si se hubiera abierto la ventana:

| Gate | Efecto |
|---|---|
| `POST DIFF` | Habría fallado: la tabla `private_message_receipts` y las 8 funciones nuevas heredan grants en producción que el manifiesto post no contenía |
| Rollback autorizado | Sus `A52_ROLLBACK_DRIFT` guards comparan ACL post; habrían abortado el rollback en producción |

Además, el diseño inicial de freeze (solo tablas existentes) dejaba abiertas las RPC
`SECURITY DEFINER` nuevas tras el commit (ya recogido en G3 → full-freeze).

---

## 2. Corrección aplicada (local, sin remoto)

1. `supabase/preflight/ch01_a52_pre_state_clone.sql` ahora incluye los `ALTER DEFAULT
   PRIVILEGES` de producción (tables, functions, sequences).
2. Recertificación completa regenerada:

| Gate | Resultado |
|---|---|
| Fidelidad pre-estado | **0** |
| Migración | **exit 0** |
| Post-verify | **18/18** |
| Privilegios | **11/11** |
| Inyección de fallos | **7/7** |
| Rollback generación/ejecución | **0 / 0** |
| `schema_diff` | **32 forward-fix · 0 inesperados** |

3. Snapshot post regenerado: `private_message_receipts` incluye `anon/service_role` con DML y
   `authenticated` sólo `SELECT,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN` (revoke de Stage F);
   las funciones nuevas incluyen `PUBLIC` + los tres roles con `EXECUTE`. Coincide con producción.

---

## 3. Artefactos y hashes vigentes

| Artefacto | SHA-256 | Estado |
|---|---|---|
| Migración `…202608270040…sql` | `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` | **sin cambios** |
| Rollback `CH01_A52_ROLLBACK_PREVIEW.sql` | `58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428` | **NUEVO** |
| Post manifest `CH01_A52_POST_STEP2_MANIFEST.json` | `CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C` | **NUEVO** |
| `a52_freeze.sql` | `7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC` | full-freeze |
| `a52_restore.sql` | `EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54` | 123 grants |

---

## 4. Estado de la autorización

La autorización previa fijaba `rollback_sha256=123CFE19…F5DB02B`. Ese artefacto ya no existe:
el rollback vigente es `58935F16…8641428`. Por tanto **la autorización anterior no cubre el
artefacto actual** y la ventana **no se abrió**. La autorización del *modo* full-freeze y del
runbook sigue siendo válida; sólo cambia el hash del rollback.

Los ejecutores (`prod-apply`, `prod-window`) ya fijan el hash nuevo y **abortan** si no coincide.

---

## 5. Frase de autorización actualizada (sustituye a la anterior)

```
AUTORIZO CH-01 A5.2 — CONTIGUOUS WINDOW A
project_ref=uvggszuvxdrdbaaedqyr
migration_sha256=6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6
rollback_sha256=58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428
mode=full-freeze window=15m deadline=8m single_file_psql=true
```

Con esa frase, el comando único es:

```bash
node scripts/ch01-a52-prod-window.mjs
```

---

## 6. Garantías de esta fase

| Acción | Conteo |
|---|---|
| Mutaciones remotas | **0** |
| Freeze activado | **0** |
| Apply / rollback | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |
| Pre-estado producción | **0 diferencias** (14:57Z) |
| Writers activos | **0** (3 muestras) |
<!-- END_ARCHIVED_SOURCE_18 -->


---

<a id="fuente-19"></a>

# Anexo 19 — CH-01 preflight de lectura

> **Límite de esta copia:** CAPTURA JSON: describe el estado observado a su checkedAt; no se consultó el remoto en esta recuperación.
> SHA256 origen: `ccb820660e86e10471098350391b5d23037f0f96fdc1855767eeebf8999a9245`.

<!-- BEGIN_ARCHIVED_SOURCE_19 -->
```json
{
  "status": "READY_FOR_REFRESHED_CONTIGUOUS_WINDOW_AUTHORIZATION",
  "checkedAt": "2026-10-20T15:25:26.348Z",
  "artifactHashes": {
    "migration": {
      "file": "202608270040_ch01_legacy_schema_reconciliation.sql",
      "expected": "6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6",
      "actual": "6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6",
      "ok": true
    },
    "rollback": {
      "file": "CH01_A52_ROLLBACK_PREVIEW.sql",
      "expected": "58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428",
      "actual": "58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428",
      "ok": true
    },
    "post_manifest": {
      "file": "CH01_A52_POST_STEP2_MANIFEST.json",
      "expected": "CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C",
      "actual": "CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C",
      "ok": true
    },
    "freeze": {
      "file": "a52_freeze.sql",
      "expected": "7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC",
      "actual": "7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC",
      "ok": true
    },
    "restore": {
      "file": "a52_restore.sql",
      "expected": "EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54",
      "actual": "EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54",
      "ok": true
    }
  },
  "identity": {
    "db": "postgres",
    "user": "postgres"
  },
  "preStateDiff": 0,
  "defaultAcl": {
    "match": true,
    "actualCount": 48,
    "expectedCount": 48,
    "actual": [
      "S|anon|SELECT",
      "S|anon|UPDATE",
      "S|anon|USAGE",
      "S|authenticated|SELECT",
      "S|authenticated|UPDATE",
      "S|authenticated|USAGE",
      "S|postgres|SELECT",
      "S|postgres|UPDATE",
      "S|postgres|USAGE",
      "S|service_role|SELECT",
      "S|service_role|UPDATE",
      "S|service_role|USAGE",
      "f|anon|EXECUTE",
      "f|authenticated|EXECUTE",
      "f|postgres|EXECUTE",
      "f|service_role|EXECUTE",
      "r|anon|DELETE",
      "r|anon|INSERT",
      "r|anon|MAINTAIN",
      "r|anon|REFERENCES",
      "r|anon|SELECT",
      "r|anon|TRIGGER",
      "r|anon|TRUNCATE",
      "r|anon|UPDATE",
      "r|authenticated|DELETE",
      "r|authenticated|INSERT",
      "r|authenticated|MAINTAIN",
      "r|authenticated|REFERENCES",
      "r|authenticated|SELECT",
      "r|authenticated|TRIGGER",
      "r|authenticated|TRUNCATE",
      "r|authenticated|UPDATE",
      "r|postgres|DELETE",
      "r|postgres|INSERT",
      "r|postgres|MAINTAIN",
      "r|postgres|REFERENCES",
      "r|postgres|SELECT",
      "r|postgres|TRIGGER",
      "r|postgres|TRUNCATE",
      "r|postgres|UPDATE",
      "r|service_role|DELETE",
      "r|service_role|INSERT",
      "r|service_role|MAINTAIN",
      "r|service_role|REFERENCES",
      "r|service_role|SELECT",
      "r|service_role|TRIGGER",
      "r|service_role|TRUNCATE",
      "r|service_role|UPDATE"
    ]
  },
  "certifiedAcl": {
    "exit": 0,
    "output": "2026-10-20T15:25:26.330Z ACL CHECK {\"identical\":true,\"tables\":912,\"functions\":40,\"schemaAcl\":7,\"expectedTables\":912,\"expectedFunctions\":40}"
  },
  "step2State": {
    "receipts": false,
    "canonical_fn": false,
    "deleted_at": false
  },
  "writerSamples": [
    {
      "active_writers": 0,
      "long_tx": 0
    },
    {
      "active_writers": 0,
      "long_tx": 0
    },
    {
      "active_writers": 0,
      "long_tx": 0
    }
  ],
  "freezeActive": false,
  "markerPresent": false,
  "remoteMutations": 0
}
```
<!-- END_ARCHIVED_SOURCE_19 -->


---

<a id="fuente-20"></a>

# Anexo 20 — CH-01 registro de intento abortado

> **Límite de esta copia:** INTENTO ABORTADO: el campo instruction es texto archivado del runner, no encargo vigente para activar freeze.
> SHA256 origen: `2796a6106554a613819fbb5749dad0a0fc39da2812d1cb43e219f3240fc7435e`.

<!-- BEGIN_ARCHIVED_SOURCE_20 -->
```json
{
  "status": "ABORT_FREEZE_NOT_ACTIVE",
  "finishedAt": "2026-10-20T14:57:08.537Z",
  "exit": 6,
  "tail": "2026-10-20T14:57:08.517Z VERIFY {\"writes_denied\":false,\"profile_writes_denied\":false,\"profile_guard\":false,\"schema_usage_denied\":false,\"reads_allowed\":true,\"rpc_denied\":false}\n",
  "instruction": "Activar freeze real (scripts/ch01-a52-prod-freeze.mjs --activate) antes del apply."
}
```
<!-- END_ARCHIVED_SOURCE_20 -->


---

<a id="fuente-21"></a>

# Anexo 21 — Plan visual anterior de agosto

> **Límite de esta copia:** ANTECEDENTE: no reemplaza el ZIP aprobado; enlaces y citas son los del documento original, sin revalidación web en esta tarea.
> SHA256 origen: `1eca23ec6e95d2049563243586e8994b9454679f9ded777c77b4b43512c87846`.

<!-- BEGIN_ARCHIVED_SOURCE_21 -->
# Plan maestro de reestructuración visual y UI de Chactivo — 2026

**Autor:** Manus AI  
**Fecha:** 28 de agosto de 2026  
**Alcance:** investigación UI/UX, dirección visual y plan técnico de interfaz.  
**Fuera de alcance:** SQL remoto, migración de datos, configuración de Supabase/Vercel, deploy, push, pruebas con cuentas reales y cambios funcionales de backend.

## 1. Dictamen de partida

Chactivo no necesita otra colección de gradientes aislados. Necesita un **sistema visual reconocible, consistente y orientado a una acción**. La auditoría local muestra una base React/Vite/Tailwind ya funcional en estructura, con `ChatPage` como superficie compleja, `ChatSidebar` como navegación contextual, `ChatMessages` con densidad tipo Telegram, `ChatInput` con varias ayudas, `OpinFeedPage` con filtros e intenciones y Baúl con una card visual más avanzada, aunque `ENABLE_BAUL=false` mantiene esa experiencia pausada.

El problema visual principal es la fragmentación. Conviven `glass-effect`, `glassmorphism-card`, colores hardcodeados, gradientes magenta/cian, componentes Lucide y Hugeicons, radios variables, varios tratamientos de botones y diferentes densidades de información. Esto hace que el producto parezca una suma de módulos heredados en lugar de una plataforma con un lenguaje visual único.

La dirección propuesta es **Midnight Community / Electric Trust**: una interfaz nocturna sobria, con color eléctrico usado para orientar y accionar, superficies con profundidad moderada, cards menos decorativas y más informativas, tipografía consistente y microinteracciones que confirman acciones reales. La propuesta conserva el carácter LGBTQ+ de Chactivo sin convertirlo en una interfaz estridente ni depender de actividad sintética.

> **Principio de producto visual:** la pantalla debe hacer evidente qué puede hacer la persona ahora, qué resultado puede esperar y dónde podrá retomar la experiencia después.

## 2. Fase 1 — Investigación UI/UX y estándares 2026

### 2.1. Figma: Auto Layout, variables y tokens

Figma describe Auto Layout como un sistema para que los diseños respondan a cambios de contenido, elementos y tamaño de pantalla. Sus propiedades de dirección, spacing, padding, alineación y resize permiten que botones, listas, dashboards y páginas se adapten sin recolocar manualmente cada capa.[1]

> “Auto layout can be used on frames so that designs will respond dynamically to content changes … making your designs responsive and adaptable.” — Figma.[1]

Para Chactivo, esto significa que una card de OPIN no debe depender de que el nombre, la comuna o el texto tengan una longitud ideal. La card debe probarse con nombre largo, cero respuestas, muchas respuestas, estado cerrado, avatar ausente y CTA traducido. En Figma, cada componente debe construirse con Auto Layout anidado y propiedades Hug contents, Fill container, Minimum y Maximum.

Figma define Variables como valores reutilizables aplicables a propiedades de diseño y prototipos. Los modos permiten representar contextos como dark/light, densidad o dispositivo sin duplicar todos los frames.[2] La recomendación es crear una colección de variables primitivas y otra semántica, con aliases entre ambas. El desarrollador no debe copiar valores hex a mano en cada frame.

La estructura Figma propuesta es:

| Colección | Ejemplos | Uso |
|---|---|---|
| `Primitive/Color` | `blue-950`, `cyan-300`, `fuchsia-400`, `slate-50` | Valores cromáticos base, no usados directamente por la mayoría de componentes |
| `Primitive/Space` | `space-1` a `space-16` | Escala de 4 px para padding, gap y separación |
| `Primitive/Shape` | radios 8, 12, 16, 20, 999 | Forma y redondeado |
| `Primitive/Elevation` | `elevation-1` a `elevation-3` | Sombras y separación de capas |
| `Semantic/Surface` | `surface-page`, `surface-card`, `surface-elevated`, `surface-overlay` | Fondo según función |
| `Semantic/Content` | `content-primary`, `content-secondary`, `content-tertiary`, `content-on-accent` | Texto y contenido sobre superficies |
| `Semantic/Action` | `action-primary`, `action-secondary`, `action-danger`, `focus-ring` | CTA, estados y foco |
| `Component/*` | `chat-bubble-own`, `opin-card`, `baul-media-card` | Valores específicos sólo cuando un componente lo necesita |

### 2.2. Tailwind, Bootstrap y primitives accesibles

El proyecto real usa Tailwind CSS 3.3.3, no Tailwind 4. La documentación actual de Tailwind 4 usa `@theme` para generar utilities desde variables CSS,[10] pero no se debe mezclar esa sintaxis sin una migración independiente. Para esta fase conviene conservar `:root` y `.dark` en `src/index.css`, mover gradualmente los valores a tokens semánticos y usar utilities existentes.

La guía responsive de Tailwind sigue un enfoque mobile-first: la utilidad sin prefijo es la base y los prefijos se aplican desde un breakpoint hacia arriba.[3] La regla para Chactivo será diseñar primero 320–430 px y después ampliar la composición a tablet y escritorio; no crear dos UIs independientes que diverjan con el tiempo.

Bootstrap 5.3 documenta Offcanvas como un panel que entra desde un borde, con trigger explícito, backdrop, cierre, control de scroll y comportamiento responsive.[4] No se propone instalar Bootstrap junto a Tailwind. Se adopta el patrón conceptual mediante los componentes Radix que ya están presentes en el proyecto: drawer/sheet móvil, panel lateral desktop, backdrop, Escape, restauración de foco y cierre visible.

Radix indica que sus primitives siguen patrones WAI-ARIA y cubren labels, navegación de teclado y gestión de foco.[6] En Chactivo deben priorizarse para Dialog, Select, Dropdown, Tabs, Label, ScrollArea y cualquier nuevo sheet. Un icono nunca será la única explicación de una acción: cada icon button debe tener nombre accesible, tooltip cuando corresponda y estado visible.

### 2.3. Cards, profundidad y glassmorphism

Material Design 3 trata tokens, cards, chips, icon buttons, navigation bars, drawers, bottom sheets y side sheets como piezas de un sistema adaptable, no como estilos aislados.[5] El patrón útil para Chactivo es separar jerarquía de contenido y decoración:

| Nivel | Tratamiento | Uso |
|---|---|---|
| Página | Fondo sólido con gradiente radial muy sutil | Evitar que el fondo compita con el feed |
| Superficie | Fondo opaco o semitransparente de baja variación | Feed, lista, panel principal |
| Elevada | Fondo ligeramente más claro y sombra corta | Card seleccionada, composer, sheet |
| Overlay | Backdrop + superficie opaca suficiente | Modal, galería, menú móvil |
| Acento | Borde o fill de color, no glow permanente | CTA, foco, estado activo |

El glassmorphism se reservará para header sticky, composer y overlays. No se aplicará a cada card: demasiado blur, transparencia y glow reduce contraste, dificulta la lectura y hace que todas las superficies parezcan iguales. La profundidad debe venir principalmente de **niveles de superficie**, no de sombras enormes.

### 2.4. Contraste, movimiento y capacidad de respuesta

WCAG 2.2 incluye criterios para contraste mínimo, contraste de elementos no textuales, reflow, foco visible, teclado, contenido en hover/focus y tiempo suficiente.[7] La guía visual utilizará como objetivo mínimo AA: 4.5:1 para texto normal, 3:1 para texto grande y 3:1 para controles/indicadores no textuales relevantes. El color no será la única señal de estado.

MDN documenta `prefers-reduced-motion` como la forma de detectar la preferencia del usuario para quitar, reducir o reemplazar movimiento no esencial; scaling y panning de elementos grandes pueden resultar problemáticos para personas con trastornos vestibulares.[8]

web.dev define INP como una medición de la latencia de clicks, taps y teclado durante la vida completa de la página, y explica que el navegador debe mostrar feedback visual en el siguiente frame aunque la operación de red tarde más.[9]

> En Chactivo, “se sintió rápido” significa que el botón cambió de estado inmediatamente, no que una operación remota haya terminado mágicamente.

## 3. Sistema visual propuesto

### 3.1. Paleta cromática

La paleta actual conserva magenta, cian y fondo oscuro, pero los colores deben pasar de ser decoración repetida a roles semánticos. Esta propuesta mantiene el ADN visual y reduce el uso indiscriminado de glow.

#### Modo oscuro

| Token | Valor | Uso |
|---|---|---|
| `--color-page` | `#0B1020` | Fondo de aplicación |
| `--color-surface` | `#11182B` | Card y panel principal |
| `--color-surface-elevated` | `#17223A` | Composer, card activa, drawer |
| `--color-surface-hover` | `#1E2B49` | Hover/pressed no destructivo |
| `--color-content-primary` | `#F8FAFC` | Títulos y mensaje principal |
| `--color-content-secondary` | `#B5C0D2` | Descripción, preview y metadata |
| `--color-content-tertiary` | `#8290A7` | Metadata de menor prioridad |
| `--color-action-primary` | `#F472B6` | CTA de intención/conexión |
| `--color-action-guidance` | `#6EE7F2` | Foco, navegación, enlaces y orientación |
| `--color-success` | `#6EE7B7` | Estado real confirmado |
| `--color-warning` | `#F7C96B` | Aviso, expiración o atención |
| `--color-danger` | `#FF8798` | Error, bloqueo o eliminación |
| `--color-content-on-accent` | `#0B1020` | Texto sobre cyan/fucsia claro |

#### Modo claro

| Token | Valor | Uso |
|---|---|---|
| `--color-page` | `#F7F8FC` | Fondo de aplicación |
| `--color-surface` | `#FFFFFF` | Card y panel principal |
| `--color-surface-elevated` | `#F1F4FA` | Card elevada y composer |
| `--color-surface-hover` | `#E8EDF6` | Hover/pressed |
| `--color-content-primary` | `#0B1220` | Títulos y texto principal |
| `--color-content-secondary` | `#48566B` | Descripciones y metadata legible |
| `--color-content-tertiary` | `#62718A` | Metadata secundaria; comprobar en contexto |
| `--color-action-primary` | `#B4236D` | CTA principal con texto blanco |
| `--color-action-guidance` | `#0E7490` | Enlaces, foco y orientación |
| `--color-success` | `#087F5B` | Confirmación |
| `--color-warning` | `#8A5A00` | Aviso |
| `--color-danger` | `#B4233C` | Error/destructivo |
| `--color-content-on-accent` | `#FFFFFF` | Texto sobre action-primary |

El chequeo determinista realizado sobre pares representativos produjo estos ratios: texto primario oscuro sobre fondo oscuro **18.10:1**, texto secundario oscuro sobre superficie **9.61:1**, cian oscuro sobre página **12.96:1**, fucsia oscuro sobre página **7.15:1**, texto primario claro sobre página clara **17.64:1**, cyan oscuro sobre blanco **5.36:1**, fucsia oscuro sobre blanco **6.17:1** y success oscuro sobre blanco **5.00:1**. Son validaciones de pares de referencia; cada componente debe volver a medirse sobre su fondo final.

### 3.2. Tipografía

Se propone conservar **Inter Variable o Inter con fallback system-ui** para evitar el coste de dos familias y mantener estabilidad de layout. La diferencia no debe venir de cargar una fuente decorativa, sino de una escala y jerarquía mejor aplicadas.

| Rol | Tamaño / line-height | Peso | Uso |
|---|---:|---:|---|
| Display | `clamp(2rem, 4vw, 3.5rem)` / 1.05 | 800 | Hero público, sólo una vez por página |
| H1 | `2rem` / 2.4rem | 750 | Título de módulo |
| H2 | `1.375rem` / 1.75rem | 700 | Bloque principal |
| H3 | `1.125rem` / 1.5rem | 650 | Card y sección |
| Body | `0.9375rem` / 1.45rem | 400 | Mensajes y publicaciones |
| Body strong | `0.9375rem` / 1.45rem | 600 | Nombre, CTA textual |
| Label | `0.8125rem` / 1.125rem | 600 | Chips, filtros y controles |
| Meta | `0.75rem` / 1rem | 500 | Hora, estado, conteo real |
| Chat message | `0.9375rem` / 1.45rem | 400/500 | Burbujas entrantes/salientes |

Los títulos deben aceptar dos líneas cuando sea necesario. Nunca se usará `truncate` para ocultar información que determine una acción; se reserva para previews secundarios.

### 3.3. Espaciado, forma, bordes y sombras

La escala base será de 4 px: `space-1=4`, `space-2=8`, `space-3=12`, `space-4=16`, `space-5=20`, `space-6=24`, `space-8=32`, `space-10=40`, `space-12=48`, `space-16=64`. El padding de pantalla será 16 px en móvil, 24 px en tablet y 32 px en desktop amplio.

| Elemento | Radio | Borde | Elevación |
|---|---:|---|---|
| Icon button | 10–12 px | 1 px sutil | Ninguna; feedback por fill/foco |
| Button | 12 px | Sólo outline/secondary | Sombra mínima |
| Chip | 999 px | 1 px semántico | Ninguna |
| Card de feed | 16 px | `1px solid rgba(255,255,255,.10)` dark | `0 8px 24px rgba(0,0,0,.18)` |
| Card de media | 20 px | Borde sutil | `0 12px 36px rgba(0,0,0,.24)` |
| Sheet/drawer | 20 px en esquinas internas | Borde superior/lateral | `0 24px 80px rgba(0,0,0,.36)` |
| Modal | 20–24 px | Borde visible | `0 24px 80px rgba(0,0,0,.42)` |
| Foco | No aplica | `3px solid focus` + offset | No depender sólo de glow |

La animación de botón será aproximadamente 120–160 ms; popover 160–220 ms; drawer 220–280 ms; modal 220–320 ms. Se animarán principalmente `opacity` y `transform`; el modo reducido debe reemplazar movimientos amplios por fade o transición instantánea.

## 4. Fase 2 — Reestructuración visual por módulo

### 4.1. Sistema de Chat: mobile y desktop

#### Diagnóstico visual actual

`ChatPage` ya monta sidebar, header, área de mensajes, composer, columna desktop de usuarios y navegación inferior. `ChatMessages.css` usa una densidad tipo Telegram: grupos de mensajes, burbujas de hasta aproximadamente 78 %, avatares de 34 px, radios unidos y colores distintos para mensajes propios y ajenos. `ChatInput` ya tiene replies, emojis, borradores, chips, ayudas, safe area y estados de foto. La oportunidad no es añadir más widgets; es **ordenar la jerarquía y reducir la competencia visual**.

#### Propuesta de layout

| Viewport | Estructura propuesta |
|---|---|
| 320–767 px | Un solo panel: header 56 px, mensajes, composer sticky y bottom nav de 64 px con safe area |
| 768–1023 px | Panel de chat completo; sidebar como drawer; bottom nav o top navigation según contexto |
| 1024–1279 px | Sidebar de 272–288 px + chat flexible; columna de usuarios se convierte en drawer/context sheet |
| 1280 px o más | Sidebar de 280 px + chat central de 640–760 px + rail de contexto de 280 px |
| 1536 px o más | Mantener ancho legible del chat; el espacio adicional se usa en rail, no en burbujas gigantes |

La lista de conversaciones privadas debe dejar de ser una mezcla visual de acciones y lista. Cada fila tendrá avatar de 40 px, nombre, preview de una o dos líneas, tiempo, badge de no leídos y estado sólo si existe una señal real. Las filas tendrán altura mínima de 68–72 px y estados `default`, `hover`, `selected`, `unread`, `muted` y `offline`.

El panel activo tendrá un header de 60 px con nombre de sala, contexto, menú de acciones y un solo indicador de estado. El cuerpo de mensajes tendrá ancho máximo legible y separación clara entre grupos. Los globos entrantes usarán superficie elevada y los propios un color de acción más oscuro o un gradiente muy controlado; ambos deben conservar texto legible. Las marcas de enviado, entregado y leído aparecerán únicamente cuando el dato exista. Si el estado no está disponible, no se dibujará una marca que parezca confirmación.

El avatar se mostrará en el primer mensaje del grupo y como placeholder de igual ancho en mensajes sucesivos para mantener alineación. La identidad se reducirá a nombre, badge de rol opcional e intención corta cuando exista. El rol nunca debe competir con el texto del mensaje.

El composer se dividirá visualmente en tres zonas: campo principal, acciones multimedia y acción de envío. El campo tendrá mínimo 48 px de alto y crecerá hasta un máximo controlado. Reply preview ocupará una fila contextual con nombre, extracto y cerrar. Emoji picker será una hoja móvil o popover desktop; los emojis no sustituirán labels de botones. El estado de foto tendrá cuatro apariencias: disponible, subiendo, completada y error/reintentar.

#### Microinteracciones

El envío debe limpiar el campo y mostrar feedback inicial inmediatamente, pero mantener una señal de error/retry si la persistencia falla. El indicador de nuevos mensajes será una pill contextual que salta al final; no cubrirá la conversación. Swipe-to-reply en móvil se mantendrá sólo si la acción queda visible y no interfiere con scroll. Typing se mostrará sólo con presencia real y desaparecerá tras timeout. Las animaciones de reacción serán breves, discretas y se desactivarán bajo reduced motion.

#### CTA del chat

El CTA principal del chat es **Enviar mensaje**. Los CTA secundarios son `Responder`, `Abrir privado`, `Adjuntar foto` y `Ver perfil`. La llamada a `Conecta` debe aparecer como contexto cuando existe una conversación o señal real, no como un panel promocional permanente. El usuario vuelve porque puede retomar una conversación y ver una respuesta, no porque el chrome le impida salir.

### 4.2. Sistema de muro / OPIN

#### Diagnóstico visual actual

`OpinFeedPage` tiene una cabecera sticky, filtros `Para ti`, `Más recientes`, `Seguidos` y otros estados, filtros por intención, grid de una a tres columnas, CTA flotante y varias secciones de actividad propia. `OpinCard` ya usa Hugeicons en varias acciones y tiene respuestas inline, seguimiento, buzón, invitación privada y fallback de avatar. Sin embargo, la card principal sigue siendo compacta, usa muchas pills y puede repartir el texto en grids demasiado anchos para una lectura social cómoda.

#### Nueva composición

La estructura objetivo será un **feed editorial legible**, no un tablero de mosaicos. En móvil habrá una columna. En desktop habrá una columna de feed de `min(100%, 720px)` y una rail secundaria de 280 px para `Tu intención`, filtros y reglas de participación. El grid de tres columnas se reservará sólo para una vista exploratoria futura y no será el default para texto.

Cada publicación tendrá:

1. Cabecera: avatar 40 px, nombre, tiempo relativo y estado de intención.
2. Contexto: chip de intención y, si la persona lo eligió, comuna coarse.
3. Texto: máximo de lectura cómodo, con `Ver más` si excede el límite.
4. Resultado: respuestas, interés o estado; sólo con datos reales.
5. Acción primaria: `Responder` o `Ver respuestas`.
6. Acciones secundarias: `Seguir`, `Buzón`, menú de seguridad y, cuando corresponda, `Invitar a privado`.

La card tendrá variantes `default`, `nueva`, `siguiendo`, `con respuestas`, `cerrada` y `propia`. No se cambiará el color completo de cada card según la intención: se usará un acento corto en el chip para evitar un feed visualmente ruidoso. `Cita`, `Conversar`, `Amistad` y otras categorías deben distinguirse por label y forma, no sólo por color.

Las reacciones se convertirán en una fila horizontal de icon buttons con nombre accesible, estado pressed y conteo. No se mostrarán emojis como sustitutos de un sistema iconográfico consistente. Si una reacción aún se representa con emoji por compatibilidad, se la encapsulará con label, tooltip y token de color.

#### Flujo de publicación

El CTA de creación será `Abrir intención` o `Publicar intención`, no una acción ambigua de “opinar”. El composer se diseñará en una tarjeta/hoja de tres pasos ligeros: qué busca la persona, qué zona aproximada desea compartir y cuándo está disponible. Se incluirá un preview antes de publicar y un estado posterior `Activa`, `Pausada` o `Cerrada`.

La cabecera explicará el circuito: **publica → recibe respuestas → pasa a privado si hay consentimiento → actualiza o cierra la intención**. En móvil, el CTA será un FAB accesible o botón sticky sólo cuando no tape el contenido; en desktop será un botón de cabecera. Nunca habrá contadores de actividad ficticios para dar sensación de vida.

#### Retorno visual

El motivo de retorno aparecerá como un centro de novedades real: `3 respuestas nuevas`, `1 interés nuevo`, `tu intención vence pronto` o `sin novedades desde tu última visita`. Las novedades se agruparán en una sección colapsable y no en banners repetitivos. Para que el usuario sienta progreso, la propia card mostrará el estado de su intención y el siguiente paso disponible.

### 4.3. El Baúl

#### Diagnóstico y estado

La card de `TarjetaUsuario` ya contiene una base media-first: proporción 4:5, imagen dominante, overlay, segunda foto, blur/reveal, estado, rol, intención, comuna coarse y CTAs `Me interesa`, privado y huella. `BaulSection` añade header sticky, refresh, filtros y orden reciente. Esta base es aprovechable, pero Baúl continúa pausado por `ENABLE_BAUL=false`; la propuesta visual no debe interpretarse como activación operativa.

#### Galería y grid

| Viewport | Galería propuesta |
|---|---|
| 320–767 px | Grid de 2 columnas, gap 12 px, ratio 4:5, información mínima sobre la foto |
| 768–1023 px | Grid de 2–3 columnas, filtros en bottom sheet o toolbar |
| 1024–1279 px | Rail de filtros de 240–280 px + grid de 3 columnas |
| 1280 px o más | Rail + grid de 3–4 columnas, max-width 1280–1440 px |

En la miniatura sólo aparecerán nombre, estado real si existe, intención corta y una etiqueta contextual. Las acciones completas no se amontonarán dentro de cada tile. Al tocar una tarjeta en móvil se abrirá un detail sheet con foto, bio, intención y tres acciones ordenadas: `Me interesa`, `Abrir privado` y menú secundario. En desktop, hover puede revelar acciones sin ocultarlas para teclado.

El visor modal tendrá fondo de contraste alto, foto con `object-contain`, navegación por flechas y swipe, contador `1/2`, thumbnails opcionales, cierre visible, Escape, foco atrapado y restaurado. La transición entre fotos será crossfade corto. El contenido sensible usará blur/reveal con copy claro, sin convertir el blur en una promesa de seguridad absoluta.

Los filtros serán chips de intención y estado, con una opción de zona coarse si el usuario la eligió. No se mostrará distancia exacta ni se inferirá proximidad sin consentimiento. Las cards con intención vencida bajarán de énfasis, pero permanecerán legibles y no se presentarán como disponibilidad actual.

### 4.4. Áreas globales, paneles y cards

La cabecera global actual mezcla marca, navegación, tema, notificaciones, avatar y CTA visitante. La reestructuración visual debe separarla en cuatro grupos: marca, navegación primaria, utilidades y cuenta. En móvil la navegación primaria se mueve a una bottom bar de máximo cuatro destinos: `Chat`, `OPIN`, `Baúl` cuando esté activo y `Conecta`. `Canales` será secundario dentro del chat o de un sheet; no debe competir como quinto destino permanente.

El CTA visitante será un único `Entrar al chat` o `Explorar OPIN`, según la pantalla. Se eliminarán adornos que parezcan una oferta o actividad no confirmada, incluido el uso de emoji como el cohete en un botón de navegación. Las acciones de tema, notificaciones y cuenta usarán icon buttons con labels.

Los paneles laterales y menús flotantes usarán el patrón de sheet: backdrop, cierre, focus management, scroll interno y ancho máximo. En desktop se convierten en rail o panel fijo cuando el espacio lo permite. Los empty states deben tener icono, título, explicación de una frase y una acción; nunca un bloque de números inventados.

## 5. Matriz de especificación visual

| Módulo | Problema visual detectado | Patrón 2026 recomendado | Impacto visual esperado |
|---|---|---|---|
| Global | Colores y gradientes aparecen sin jerarquía común | Tokens primitivo → semántico → componente | Marca unificada y menor ruido |
| Global | Glassmorphism repetido en demasiadas superficies | Glass sólo en shell/overlay; surfaces opacas por niveles | Mejor contraste y profundidad más profesional |
| Global | Header mezcla marca, CTA y utilidades | Header por grupos + CTA único | Comprensión más rápida |
| Global | Cinco destinos pueden competir en navegación móvil | Bottom bar de máximo cuatro; secundarios en sheet | Menos carga cognitiva |
| Global | Iconos y emojis conviven sin criterio | Hugeicons para acciones nuevas; labels accesibles; compatibilidad gradual | Mayor coherencia y reconocimiento |
| Chat | Sidebar, chat y rail no tienen una jerarquía responsive explícita | Desktop de dos/tres columnas; móvil de una tarea + drawer | Más espacio útil y orientación clara |
| Chat | Burbuja y metadata pueden competir | Bubble max 640–760 px, metadata secundaria y grupos | Lectura más cómoda |
| Chat | Estados de lectura podrían parecer confirmados aunque falte dato | Mostrar enviado/entregado/leído sólo si existe | Confianza y comprensión |
| Chat | Composer reúne demasiadas ayudas | Campo principal + tools secundarios + feedback inline | Menos fricción para escribir |
| Chat | Foto necesita estados visibles | Disponible/subiendo/éxito/error/retry | Menos incertidumbre |
| OPIN | Grid amplio reduce lectura del texto | Feed de 720 px + rail contextual desktop | Más legibilidad y conversación |
| OPIN | Muchas pills de colores saturan la vista | Una etiqueta de intención + estados semánticos | Más foco en la publicación |
| OPIN | Reacciones dependen de emoji | Icon buttons con pressed/count/tooltip | Mejor comprensión y accesibilidad |
| OPIN | CTA de publicación no comunica resultado | `Publicar intención` + preview + estado | Mayor claridad de propósito |
| OPIN | Retorno disperso en varias secciones | Centro de novedades real y estado de intención | Más motivos legítimos para volver |
| Baúl | Media y acciones pueden competir | Tile 4:5 + detail sheet/modal con CTA jerarquizado | Consumo visual rápido sin perder contexto |
| Baúl | Visor necesita contexto y control | Lightbox accesible con swipe, arrows, counter y reveal | Mejor consumo y seguridad percibida |
| Baúl | Geolocalización puede dominar la card | Zona coarse opt-in, sin distancia exacta | Privacidad y confianza |
| Baúl | Función pausada puede parecer rota | Empty state de disponibilidad explícita | Expectativa correcta hasta activar backend |
| Cards | Radios, sombras y bordes varían por módulo | Shape/elevation tokens | Lenguaje visual consistente |
| Responsive | Elementos se ocultan sin una estrategia común | Mobile-first + Auto Layout + min/max + reflow | Menos saltos y mejor uso en 320 px |
| Motion | Animaciones grandes o permanentes distraen | Duraciones cortas, causalidad y reduced motion | Sensación de calidad sin fatiga |

## 6. Plan técnico de implementación visual

### Fase 0 — Figma y contrato visual

Crear un archivo Figma con páginas `Foundations`, `Components`, `Chat`, `OPIN`, `Baúl` y `Responsive QA`. Definir variables de color, spacing, typography, radius, elevation y motion. Crear componentes con variantes `default`, `hover`, `pressed`, `focus`, `disabled`, `loading`, `error` y `empty`. Probar contenido largo y ausencia de avatar antes de exportar cualquier especificación.

Los componentes mínimos de Figma serán `AppShell`, `Header`, `BottomNav`, `IconButton`, `Avatar`, `StatusPill`, `Surface`, `ConversationRow`, `MessageBubble`, `Composer`, `OpinCard`, `IntentChip`, `BaulMediaCard`, `DetailSheet` y `MediaViewer`.

### Fase 1 — Tokens y primitives en React/Tailwind 3

Mantener `src/index.css` como fuente CSS compatible con Tailwind 3.3.3. Añadir tokens semánticos para página, superficie, contenido, acción, foco, estado, spacing, radius, elevation y motion. Evitar introducir `@theme` de Tailwind 4 en este repositorio.

Crear o consolidar primitives reutilizables en `src/components/ui/`: `Surface`, `IconButton`, `StatusPill`, `Avatar`, `EmptyState`, `Sheet` y `FocusRing`. Usar Radix para Dialog, Select, Dropdown, Tabs, ScrollArea y Label. No instalar Bootstrap; reutilizar su patrón Offcanvas con los primitives existentes.

Criterio de salida: no más de un conjunto de tokens para cada rol, foco visible, dark/light consistente, no degradación del layout actual y una matriz de contraste documentada.

### Fase 2 — Shell global y navegación

Refactorizar visualmente `Header`, `Footer`, `ChatBottomNav` y wrappers de página, sin cambiar todavía el contrato de datos. Separar marca, navegación, utilidades y cuenta. Limitar la bottom navigation a cuatro destinos cuando Baúl esté habilitado. Eliminar la dependencia visual de emojis para acciones de navegación.

Criterio de salida: el usuario identifica Chat, OPIN, Conecta y la salida de la pantalla en menos de cinco segundos; no existe un CTA duplicado que compita por prioridad.

### Fase 3 — Chat

Aplicar el layout responsive a `ChatPage`, `ChatSidebar`, `ChatHeader`, `ChatMessages`, `ChatInput`, `ChatOnlineUsersColumn` y `ChatBottomNav`. Extraer `ConversationRow`, `MessageBubble`, `MessageGroup`, `UnreadPill`, `ComposerToolbar` y `AttachmentState` sin reescribir la lógica de persistencia.

Prioridades visuales: una sola acción primaria por superficie, estados de envío inmediatos, feedback de error/retry, composer estable sobre teclado y safe area, rail desktop sólo cuando haya ancho y drawers con foco correcto.

Criterio de salida: 320, 360, 390, 430, 768, 1024, 1280 y 1536 px; teclado; Escape; Tab; reduced motion; light/dark; mensaje largo; imagen pendiente/error; conversación vacía y desconectada.

### Fase 4 — OPIN

Rediseñar `OpinCard`, `OpinFeedPage`, `OpinCommentsModal` y el composer de nueva intención. Pasar de grid de cards compactas como default a feed legible con rail contextual en desktop. Simplificar reacciones, ordenar CTA, mejorar estados y hacer visible el ciclo publicar → responder → privado → actualizar/cerrar.

No modificar el significado de los datos en esta fase. No inventar conteos para llenar la card. Si una métrica no está disponible, usar estado vacío o no mostrarla. Los colores de intención deben ser tokens y no combinaciones hex repetidas.

Criterio de salida: una persona puede identificar autor, intención, antigüedad, respuestas y acción principal sin abrir un menú; una publicación propia muestra su siguiente paso.

### Fase 5 — Baúl

Cuando producto y backend autoricen su reactivación, aplicar el nuevo grid a `BaulSection`, `TarjetaUsuario`, `MatchModal` y el visor de media. La implementación visual debe mantenerse compatible con `ENABLE_BAUL=false`: el estado pausado será un empty state deliberado, no una pantalla que simule tarjetas.

Criterio de salida visual: tile legible en dos columnas móviles, detalle accesible, visor usable con teclado/touch, blur/reveal controlado, CTA jerarquizado, avatar con fallback y zona coarse. La activación funcional exige una validación separada de Auth, Storage, RLS, RPC y Realtime; este plan no la ejecuta.

### Fase 6 — QA visual y medición

Usar una matriz de pruebas con los viewports indicados, zoom de 200 %, contraste medido, navegación por teclado, lector de pantalla básico, `prefers-reduced-motion`, red lenta, estados vacíos y contenido de longitud extrema. Ejecutar build y tests locales después de cada fase.

Medir en campo sólo después de desplegar y con consentimiento: CTR de `Entrar al chat`, primer mensaje, publicación de intención, respuesta a OPIN, transición a privado, retorno a 7 días, error de upload y Web Vitals/INP. Estas métricas son criterios de evaluación, no promesas de crecimiento.

## 7. Orden recomendado de trabajo

| Orden | Entrega | Riesgo | Motivo |
|---:|---|---|---|
| 1 | Tokens, surfaces, typography, button/icon states | Bajo | Evita rediseñar cada módulo con valores distintos |
| 2 | Header, bottom nav, sheets y empty states | Medio | Hace visible la nueva identidad desde cualquier ruta |
| 3 | Chat shell y composer | Medio | Es el activo central y tiene más tráfico/uso |
| 4 | OPIN feed/card/composer | Medio | Convierte el muro en producto reconocible |
| 5 | Baúl grid/detail/viewer | Alto | La función sigue pausada y no debe activarse sólo por estética |
| 6 | QA visual, accesibilidad y performance | Medio | Evita confundir un screenshot atractivo con calidad operativa |

## 8. Criterios de éxito y límites

El éxito visual no será “añadir más brillo”. Será que una persona reconozca una acción principal, lea el contenido sin pelear con la interfaz, entienda los estados, pueda navegar con dedo o teclado y perciba que Chat, OPIN y Baúl pertenecen al mismo producto.

No se promete una tasa específica de conversión, retención o crecimiento. La retención visual sólo puede medirse con tráfico real y cohortes reales. La propuesta tampoco certifica que Storage, Realtime, RLS o cualquier función remota esté operativa. El plan es estrictamente visual y no sustituye la validación de backend.

## Referencias

[1]: https://help.figma.com/hc/en-us/articles/360040451373-Guide-to-auto-layout "Figma Learn — Guide to auto layout"

[2]: https://help.figma.com/hc/en-us/articles/15339657135383-Guide-to-variables-in-Figma "Figma Learn — Guide to variables in Figma"

[3]: https://tailwindcss.com/docs/responsive-design "Tailwind CSS — Responsive design"

[4]: https://getbootstrap.com/docs/5.3/components/offcanvas/ "Bootstrap 5.3 — Offcanvas"

[5]: https://m3.material.io/foundations/design-tokens "Material Design 3 — Design tokens"

[6]: https://www.radix-ui.com/primitives/docs/overview/accessibility "Radix Primitives — Accessibility"

[7]: https://www.w3.org/TR/WCAG22/ "W3C — Web Content Accessibility Guidelines 2.2"

[8]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion "MDN — prefers-reduced-motion CSS media feature"

[9]: https://web.dev/articles/inp "web.dev — Interaction to Next Paint"

[10]: https://tailwindcss.com/docs/theme "Tailwind CSS — Theme variables"
<!-- END_ARCHIVED_SOURCE_21 -->


---

<a id="fuente-22"></a>

# Anexo 22 — Prompt original: contract layer

> **Límite de esta copia:** PROMPT HISTÓRICO YA ATENDIDO: preserva el scope y pedido de su fase; no reejecutar su objective como tarea nueva al recuperar contexto.
> SHA256 origen: `296f6681e864b882574020d99e4a41dd43036ef7d8f22858f9fab85ec1c782f6`.

<!-- BEGIN_ARCHIVED_SOURCE_22 -->
```yaml
prompt:
  id: CHACTIVO_AGENT2_CHAT2_INTEGRATION_CONTRACT_LAYER
  version: "1.0"

  agent_id: "CHAT2-INTEGRATION"
  project: "CHATACTIVO 2"
  front: "CHAT2"
  phase: "PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER"

  mode: "IMPLEMENT_PORTS_ADAPTERS_VIEWMODELS_ONLY"

  objective: >
    Prepare the technical integration layer that Lovable will later consume
    when implementing the approved Magic Patterns Chatactivo 2 frontend.

    Lovable has NOT implemented the frontend yet.

    Therefore DO NOT recreate the Magic Patterns screens and DO NOT perform
    the visual redesign.

    Instead, convert the completed Magic→real audit into stable frontend
    contracts over the existing Chatactivo functionality.

  concurrent_agent:
    id: "CH01-BACKEND"

    owns:
      - Supabase migration
      - schema
      - RPC
      - RLS
      - realtime
      - CH-01 security
      - Step 2

    hard_rule: >
      Never modify CH-01 files or resolve backend blockers owned by the
      CH01-BACKEND agent.

  # ==========================================================
  # SOURCE OF TRUTH
  # ==========================================================

  sources:

    product_visual:
      source: "approved Magic Patterns prototype"
      usage: "reference only"

    integration_audit:
      source: "CHAT2_MAGIC_TO_REAL integration audit"
      status: "PARTIAL"
      adapters_defined: "A01-A19"

    functionality:
      source: "real Chatactivo repository"

    backend:
      source: "CH-01 contracts"
      rule: >
        Use only contracts that are actually available/certified.
        Never assume pending Step 2 functionality exists.

  # ==========================================================
  # THIS AGENT DOES NOT BUILD THE UI
  # ==========================================================

  do_not_build:
    - Landing visual redesign
    - Ahora visual redesign
    - OPIN visual redesign
    - Chat visual redesign
    - Personas visual redesign
    - Profile visual redesign
    - Settings visual redesign
    - new design system
    - Magic Patterns JSX clone
    - Lovable screens

  reason: >
    Those belong to Lovable after this contract layer is ready.

  # ==========================================================
  # OWNERSHIP
  # ==========================================================

  allowed_new_code:
    - "src/adapters/chat2/**"
    - "src/controllers/chat2/**"
    - "src/viewmodels/chat2/**"
    - "src/contracts/chat2/**"
    - "tests/chat2/contracts/**"

  protected:
    - "supabase/**"
    - "scripts/ch01*"
    - "CH01*"
    - "src/services/**"
    - "src/contexts/**"
    - "src/App.jsx"
    - "src/routing/**"
    - "src/config/**"
    - "src/pages/** existing"
    - "src/components/** existing"
    - "package.json"
    - "lockfiles"
    - "vite.config.*"
    - "firebase configuration"
    - "deploy configuration"

  hard_rule: >
    Existing services/contexts may be READ and imported but not modified.

  # ==========================================================
  # MAIN WORK: A01-A19
  # ==========================================================

  adapters:

    audit_all:
      - A01
      - A02
      - A03
      - A04
      - A05
      - A06
      - A07
      - A08
      - A09
      - A10
      - A11
      - A12
      - A13
      - A14
      - A15
      - A16
      - A17
      - A18
      - A19

    for_each_adapter:

      determine:
        - existing underlying service
        - exact callable methods
        - input contract
        - output contract
        - success semantics
        - error semantics
        - loading semantics
        - authoritative IDs
        - auth requirement
        - backend dependency
        - supported capabilities
        - unsupported capabilities

      classify:
        - READY
        - PARTIAL
        - BLOCKED_CH01
        - BLOCKED_PRODUCT_DECISION
        - UNSUPPORTED

  # ==========================================================
  # CAPABILITY CONTRACT
  # ==========================================================

  capability_flags:

    objective: >
      Lovable must never infer that the presence of a button in Magic Patterns
      means the capability exists.

    examples:

      private_requests:
        canSend: true
        canAccept: true
        canReject: true
        canCancel: "derive from real backend"
        hasExpiration: "derive from real backend"

      account:
        canScheduleDeletion: false

      profile:
        canChangeAvatar: true
        hasPhotoAlbum: false

      notifications:
        hasRealtimeInbox: "derive from current certified service"
        hasPushSupabase: false

    requirement: >
      Produce explicit capabilities from real functionality.
      Never enable unsupported behavior.

  # ==========================================================
  # VIEW MODELS
  # ==========================================================

  view_models:

    produce_stable_shapes_for:
      - Auth
      - User
      - Profile
      - OPIN
      - OPINComment
      - OPINReaction
      - Esencia
      - Room
      - RoomPresence
      - Conversation
      - PrivateMessage
      - PrivateRequest
      - Notification
      - Person
      - Favorite
      - Interest
      - Match
      - Media
      - Block
      - Report

    rule: >
      The view model must hide backend implementation details.

      Lovable must never know:
        Firestore collection names
        Supabase table names
        RPC names
        storage buckets
        RLS implementation
        backend selectors

  # ==========================================================
  # MUTATION CONTRACT
  # ==========================================================

  mutation_contract:

    hard_rule: >
      Every action exposed to Lovable must return explicit confirmed success
      or explicit failure.

    prohibit:
      - treating resolved Promise as automatic success
      - swallowing {error}
      - swallowing false
      - simulated success
      - timer-based success

    standard_shape_example:
      success:
        ok: true
        data: "<result>"

      failure:
        ok: false
        code: "<stable-code>"
        message: "<safe-message>"

  # ==========================================================
  # CRITICAL BLOCKERS
  # ==========================================================

  blockers:

    B01:
      dependency: "CH-01 Step 2 remote certification"
      action: "BLOCK affected ports"

    B02:
      dependency: "OPIN Firebase/Supabase cutover"
      action: >
        Do not create a new OPIN persistence implementation.
        Keep target adapter BLOCKED where necessary.

    B03:
      dependency: "private consent server enforcement"
      action: >
        Do not expose create-private-conversation capability as READY until
        backend guarantees accepted consent.

    B04:
      dependency: "public/guest/routes/room policy"
      action: >
        Navigation contract may describe destinations but must not implement
        route/authorization policy.

  # ==========================================================
  # EXISTING FUNCTIONALITY
  # ==========================================================

  prioritize_ready_contracts:

    inspect_and_wrap_where_safe:
      - authentication
      - profile read/update
      - avatar upload
      - favorites
      - Baul interest/match
      - room messaging
      - presence
      - notifications
      - blocking
      - supported reports
      - PWA install capability
      - community policy state

    important: >
      Wrapping an existing service does NOT certify its backend.
      Preserve the existing semantics and expose its current capability only.

  # ==========================================================
  # TESTS
  # ==========================================================

  tests:

    require:
      - mapper tests
      - stable output shape tests
      - capability flag tests
      - explicit failure propagation
      - no fake success
      - no backend selection inside view adapter
      - no Firebase/Supabase SDK imports from CHAT2 contract layer where avoidable
      - no unauthorized writes

    do_not_claim:
      - backend production certification
      - CH-01 PASS
      - RLS certification
      - remote Step 2 completion
      - full CHAT2 readiness

  # ==========================================================
  # LOVABLE HANDOFF
  # ==========================================================

  deliverables:

    - "CHAT2_A01_A19_IMPLEMENTATION_STATUS.md"
    - "CHAT2_FRONTEND_PORTS_REFERENCE.md"
    - "CHAT2_VIEW_MODEL_REFERENCE.md"
    - "CHAT2_CAPABILITY_MATRIX.md"
    - "CHAT2_LOVABLE_CALLBACK_CONTRACT.md"
    - "CHAT2_BLOCKED_FUNCTIONS.md"
    - "CHAT2_INTEGRATION_LAYER_REPORT.md"

  lovable_reference:

    for_each_screen_document:
      include:
        - data props Lovable receives
        - callbacks Lovable may call
        - loading contract
        - error contract
        - empty contract
        - capability flags
        - unsupported controls
        - navigation intent only

  # ==========================================================
  # FINAL STATE
  # ==========================================================

  final_gate:

    pass_if:
      - every A01-A19 classified
      - every READY adapter has tests
      - blocked contracts remain honestly blocked
      - no backend duplicated
      - no visual frontend duplicated
      - no CH-01 owned file modified

    emit:
      - "CHAT2_INTEGRATION_CONTRACT_LAYER_PASS"
      - "LOVABLE_TECHNICAL_HANDOFF_PREPARED"

  final_instruction: >
    Do not build Chatactivo 2 screens.

    Lovable will build the visual frontend from the approved Magic Patterns
    prototype.

    Your role is to ensure that when Lovable begins, every available function
    has a safe, documented and stable frontend contract, and every unavailable
    function is explicitly capability-gated rather than simulated.
```
<!-- END_ARCHIVED_SOURCE_22 -->


---

<a id="fuente-23"></a>

# Anexo 23 — Prompt original: real host binding kit

> **Límite de esta copia:** PROMPT HISTÓRICO YA ATENDIDO: preserva el scope y pedido de su fase; no reejecutar su objective como tarea nueva al recuperar contexto.
> SHA256 origen: `7ba83fceddec7d34cdfaf673b7b30fde10ef0e2cc6a6bcde46e75004e1b51982`.

<!-- BEGIN_ARCHIVED_SOURCE_23 -->
```yaml
prompt:
  id: CHACTIVO_AGENT2_CHAT2_REAL_HOST_BINDING_KIT
  version: "1.0"

  agent_id: "CHAT2-INTEGRATION"
  project: "CHATACTIVO 2"
  front: "CHAT2"
  phase: "REAL_HOST_BINDING_KIT"

  mode: "IMPLEMENT_ISOLATED_REAL_BINDINGS"

  inherited_certification:
    contract_layer:
      status: "PASS"
      gates:
        - "CHAT2_INTEGRATION_CONTRACT_LAYER_PASS"
        - "LOVABLE_TECHNICAL_HANDOFF_PREPARED"

      tests:
        passed: 146
        failed: 0

      contract_version: "1.0.0"

  objective: >
    Bind the certified CHAT2 contract layer to the EXISTING real Chatactivo
    services/contexts for capabilities that are currently safe and supported.

    This is still NOT the Lovable visual implementation.

    Do not create pages, routes, presentation components or a second app shell.

    Produce an isolated host-binding/composition kit that engineering can later
    mount behind Lovable's approved presentation.

  # ==========================================================
  # CONCURRENCY
  # ==========================================================

  concurrent_agent:
    id: "CH01-BACKEND"
    status: "ACTIVE"

    hard_rule: >
      CH01-BACKEND owns Supabase migration/schema/RPC/RLS and its artifacts.

      Never reset, clean, stash, checkout, revert, modify or overwrite
      CH-01 work.

    if_CH01_files_change_during_execution:
      action:
        - "record MOVING_BASELINE"
        - "re-read only directly affected contracts if relevant"
        - "do not restart the whole phase"
        - "do not adopt unverified CH-01 results as certified backend truth"

  # ==========================================================
  # EXISTING CERTIFIED CHAT2 FILES
  # ==========================================================

  preserve:
    - "src/contracts/chat2/**"
    - "src/adapters/chat2/**"
    - "src/viewmodels/chat2/**"
    - "src/controllers/chat2/**"
    - "tests/chat2/contracts/**"

  rule: >
    Do not redesign the 1.0.0 public contract unless a real contradiction is
    demonstrated.

    If a contradiction exists, report it explicitly before changing the
    public shape.

  # ==========================================================
  # ALLOWED NEW WRITE SURFACE
  # ==========================================================

  allowed_new_files:
    - "src/integration/chat2/**"
    - "src/bridges/chat2/**"
    - "tests/chat2/integration/**"
    - "CHAT2_HOST_BINDING_*.md"

  existing_files:
    default: "READ_ONLY"

  # ==========================================================
  # PROTECTED
  # ==========================================================

  do_not_modify:
    - "supabase/**"
    - "scripts/ch01*"
    - "CH01*"
    - "src/services/**"
    - "src/contexts/**"
    - "src/App.jsx"
    - "src/routing/**"
    - "src/config/**"
    - "src/pages/**"
    - "src/components/**"
    - "src/index.css"
    - "tailwind.config.js"
    - "package.json"
    - "lockfiles"
    - "vite.config.*"
    - "firebase configuration"
    - "deployment configuration"

  prohibit:
    - "new Supabase queries"
    - "new Firebase queries"
    - "new RPCs"
    - "schema changes"
    - "new realtime registries"
    - "new heartbeat"
    - "new persistence stores"
    - "localStorage as business truth"
    - "fake success"
    - "fake backend state"
    - "routes"
    - "visual pages"
    - "Magic Patterns UI"
    - "Lovable UI"

  # ==========================================================
  # REAL BINDINGS
  # ==========================================================

  work:

    step_1:
      name: "Map real callable bindings"

      for_each_contract_A01_A19:
        determine:
          - "which existing service/context method supplies it"
          - "whether that method is currently callable"
          - "whether actor/session can be derived safely"
          - "whether result semantics match contract 1.0.0"
          - "whether it is READY, PARTIAL or BLOCKED"

    step_2:
      name: "Implement READY bindings"

      rule: >
        Only implement a binding when its existing source is already usable
        without inventing backend behavior.

      examples_to_evaluate:
        - "auth snapshot/login/register where contract permits"
        - "own profile"
        - "avatar upload/set"
        - "favorites"
        - "Baul reads/actions explicitly supported"
        - "theme read"
        - "community policy snapshot"
        - "safety actions supported by real IDs"
        - "PWA real install event"
        - "activity verification read"

    step_3:
      name: "Keep unsafe capabilities blocked"

      blockers:

        B01:
          name: "CH-01 remote Step2 certification"

        B02:
          name: "OPIN Firebase/Supabase corpus and cutover"

        B03:
          name: "private conversation consent enforcement"

        B04:
          name: "public/guest/routes/rooms product policy"

      rule: >
        No binding may turn true merely because a service function exists.
        Capability must match the approved product semantics.

    step_4:
      name: "Create host composition factory"

      objective: >
        Produce a single composition entry point capable of assembling the
        CHAT2 contract surface from approved existing dependencies.

      requirements:
        - "one authenticated actor source"
        - "one session scope"
        - "explicit dispose/lifecycle"
        - "no second provider"
        - "no second listener registry"
        - "no backend selector exposed to presentation"
        - "blocked capabilities remain false"

      important: >
        The factory is not mounted into App.jsx in this phase.

    step_5:
      name: "Theme and PWA bridges"

      objective: >
        Provide the minimal real bridge needed for Lovable presentation to
        consume current theme/PWA state without creating replacement providers.

      do_not:
        - "change global theme behavior"
        - "enable unsupported dark persistence"
        - "change manifest/service worker"
        - "simulate beforeinstallprompt"

  # ==========================================================
  # RESULT SEMANTICS
  # ==========================================================

  result_contract:

    require:
      success: "{ ok:true, data }"
      failure: "{ ok:false, code, message }"

    rules:
      - "provider false = failure"
      - "{error} = failure"
      - "missing confirmation = failure or UNKNOWN, never success"
      - "Promise resolution alone != success"
      - "no timer-generated success"

  # ==========================================================
  # SESSION SAFETY
  # ==========================================================

  session_rules:

    require:
      - "actor derives from real hydrated session"
      - "no UI-provided actor IDs for authorization"
      - "resource results from previous session cannot leak after account switch"
      - "dispose cancels/ignores stale callbacks"
      - "logout invalidates session-scoped resources"

  # ==========================================================
  # TESTS
  # ==========================================================

  tests:

    create_under:
      - "tests/chat2/integration/**"

    require:
      - "real module binding existence"
      - "contract shape preserved"
      - "success propagation"
      - "false/error propagation"
      - "blocked callback never invokes dependency"
      - "session switch isolation"
      - "dispose behavior"
      - "no duplicate listeners/registries"
      - "no forbidden SDK/query imports"
      - "no direct table/RPC knowledge leaked to presentation"
      - "capability matrix matches actual binding availability"

    preserve:
      contract_suite:
        expected: "146/146 PASS"

  # ==========================================================
  # NO FALSE CERTIFICATION
  # ==========================================================

  do_not_claim:
    - "CH-01 PASS"
    - "RLS certified"
    - "Step2 remotely applied"
    - "Firebase migration complete"
    - "CHAT2 production ready"
    - "Lovable UI complete"
    - "READY_FOR_CONTROLLED_LOVABLE_FRONTEND_BUILD unless all required gate conditions truly become satisfied"

  # ==========================================================
  # DELIVERABLES
  # ==========================================================

  deliverables:
    - "CHAT2_HOST_BINDING_MATRIX.md"
    - "CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md"
    - "CHAT2_HOST_COMPOSITION_REFERENCE.md"
    - "CHAT2_LOVABLE_BINDING_HANDOFF.md"
    - "CHAT2_HOST_BINDING_REPORT.md"

  report_must_include:
    - "A01-A19 binding state"
    - "READY binding count"
    - "PARTIAL binding count"
    - "BLOCKED binding count"
    - "exact existing dependency behind every READY callback"
    - "callbacks still blocked and why"
    - "files created"
    - "existing files modified count"
    - "contract regression"
    - "integration tests"
    - "concurrent CH-01 changes observed"
    - "final gate"

  # ==========================================================
  # FINAL GATE
  # ==========================================================

  final_gate:

    PASS:
      require:
        - "all currently safe bindings implemented"
        - "unsafe bindings remain capability-gated"
        - "contract 1.0.0 preserved"
        - "contract tests green"
        - "new integration tests green"
        - "0 protected existing files modified"

      emit:
        - "CHAT2_REAL_HOST_BINDING_KIT_PASS"
        - "CHAT2_LOVABLE_BINDINGS_READY_FOR_AVAILABLE_CAPABILITIES"

    blocked:
      emit:
        - "CHAT2_REAL_HOST_BINDING_KIT_BLOCKED"

  final_instruction: >
    Do not build the visual frontend.

    Do not mount CHAT2 into the current application.

    Prepare the real host bindings behind the already-certified contract so
    Lovable can later consume a narrow stable interface.

    Anything whose backend or product semantics are unresolved remains
    explicitly blocked.
```
<!-- END_ARCHIVED_SOURCE_23 -->


---

<a id="fuente-24"></a>

# Anexo 24 — Prompt original: runtime certification

> **Límite de esta copia:** PROMPT HISTÓRICO YA ATENDIDO: preserva el scope y pedido de su fase; no reejecutar su objective como tarea nueva al recuperar contexto.
> SHA256 origen: `7b144c9022d0f48bfec1b4eb7036351d87d7459f217c167ba6c5e8db4bd91b6f`.

<!-- BEGIN_ARCHIVED_SOURCE_24 -->
```yaml
prompt:
  id: CHACTIVO_AGENT2_CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT
  version: "1.0"

  agent_id: "CHAT2-INTEGRATION"
  project: "CHATACTIVO 2"
  front: "CHAT2"
  phase: "REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION"

  mode: "CERTIFY_REAL_MODULE_GRAPH_WITHOUT_PRODUCT_MOUNT"

  inherited_state:

    contract_layer:
      status: "PASS"
      contract_version: "1.0.0"
      tests: "146/146 PASS"

    real_host_binding_kit:
      status: "PASS"
      tests: "118/118 PASS"

    accumulated_tests:
      total: 264
      failed: 0

    bindings:
      ready_conditional: 23
      pwa_partial: 2
      blocked: 76
      total_callbacks: 101

    gates:
      - "CHAT2_INTEGRATION_CONTRACT_LAYER_PASS"
      - "CHAT2_REAL_HOST_BINDING_KIT_PASS"
      - "CHAT2_LOVABLE_BINDINGS_READY_FOR_AVAILABLE_CAPABILITIES"

  objective: >
    Prove that the certified CHAT2 host-binding kit can load and compose
    against the ACTUAL existing Chatactivo application module graph,
    rather than only test doubles.

    Do not mount CHAT2 into the product.

    Do not build Lovable UI.

    Do not change routes, providers, services or backend.

    This phase is a runtime/module-graph certification of the integration seam.

  # ============================================================
  # CONCURRENCY
  # ============================================================

  concurrent_front:

    agent_id: "CH01-BACKEND"
    front: "CH-01"
    status: "ACTIVE"

    hard_rules:
      - "Do not touch supabase/**."
      - "Do not touch scripts/ch01*."
      - "Do not touch CH01*."
      - "Do not adopt local CH-01 rehearsal results as remote certification."
      - "Do not reset/stash/revert/overwrite concurrent work."

    if_CH01_files_move:
      action:
        - "record MOVING_BASELINE"
        - "ignore unless an imported dependency for CHAT2 actually changed"
        - "do not restart unrelated certification"

  # ============================================================
  # EXISTING CHAT2 SURFACE
  # ============================================================

  preserve_exactly:
    - "src/contracts/chat2/**"
    - "src/adapters/chat2/**"
    - "src/viewmodels/chat2/**"
    - "src/controllers/chat2/**"
    - "src/integration/chat2/**"
    - "src/bridges/chat2/**"

  public_contract:
    version: "1.0.0"

    rule: >
      Do not change the public contract to make the real module graph pass.

      If a real contradiction exists, report it as a defect instead of
      weakening or reshaping the contract silently.

  # ============================================================
  # ALLOWED WRITE SURFACE
  # ============================================================

  allowed_new_files:
    - "tests/chat2/runtime/**"
    - "scripts/chat2-runtime-cert/**"
    - "CHAT2_REAL_MODULE_GRAPH_*.md"

  existing_files:
    default: "READ_ONLY"

  protected_existing_files:
    - "src/services/**"
    - "src/contexts/**"
    - "src/App.jsx"
    - "src/routing/**"
    - "src/config/**"
    - "src/pages/**"
    - "src/components/**"
    - "src/integration/chat2/**"
    - "src/bridges/chat2/**"
    - "src/contracts/chat2/**"
    - "package.json"
    - "lockfiles"
    - "vite.config.*"
    - "firebase config"
    - "deployment config"

  # ============================================================
  # REAL MODULE GRAPH
  # ============================================================

  certification:

    step_1:
      name: "REAL IMPORT GRAPH"

      require:
        - "Load the actual existing modules referenced by realServices.js."
        - "Resolve their real exports."
        - "Verify no binding references a nonexistent export."
        - "Verify module initialization does not require creating a second provider."
        - "Verify module loading does not register unexpected listeners/writers merely by import."

    step_2:
      name: "REAL HOST COMPOSITION"

      objective: >
        Instantiate createHostBindings using actual application modules or the
        closest safe real runtime composition possible without mounting App.jsx.

      require:
        - "single auth/session provenance"
        - "real export compatibility"
        - "contract version remains 1.0.0"
        - "23 conditional bindings resolve only when their real dependencies exist"
        - "blocked callbacks remain blocked"
        - "missing module/config results in safe capability=false"

    step_3:
      name: "RUNTIME RESULT SEMANTICS"

      certify:
        - "false is not converted to success"
        - "undefined confirmation is not converted to success"
        - "provider error becomes safe Result failure"
        - "REGISTRATION_UNCONFIRMED keeps exact semantics"
        - "avatar upload and profile setAvatar remain two confirmations"
        - "block and report remain separate operations"
        - "Esencia create does not imply Esencia feed availability"

    step_4:
      name: "SESSION LIFECYCLE"

      certify:
        - "initial unauthenticated state"
        - "authenticated hydration"
        - "same-user state update"
        - "account switch"
        - "logout"
        - "dispose"
        - "late async result after session change"

      hard_rule: >
        No private resource from the previous actor may remain observable after
        the session scope changes.

    step_5:
      name: "PWA PARTIAL TRUTH"

      objective: >
        Determine whether the two PWA partial bindings can be truthfully
        completed using the existing real host state/event without modifying
        the current provider/PWA infrastructure.

      if_yes:
        - "certify the bridge contract"
        - "do not mount it"

      if_no:
        - "leave PARTIAL"
        - "state exact missing forwarding seam"

      prohibit:
        - "simulating beforeinstallprompt"
        - "treating accepted as installed"
        - "adding service workers"
        - "modifying manifest"

  # ============================================================
  # NO REMOTE PRODUCT MUTATION
  # ============================================================

  remote_boundary:

    default: "NO_REMOTE_WRITES"

    prohibit:
      - "Supabase mutation"
      - "Firebase mutation"
      - "RPC mutation"
      - "real account creation"
      - "real message creation"
      - "real OPIN creation"
      - "real media upload"
      - "real notification"
      - "real report"
      - "real block"

    rule: >
      Runtime certification may load the real module graph but must not produce
      product data or modify remote state.

  # ============================================================
  # B01-B04
  # ============================================================

  blockers:

    B01:
      name: "CH-01 remote Step2"
      required_behavior: "remain BLOCKED until independently certified"

    B02:
      name: "OPIN Firebase/Supabase corpus"
      required_behavior: "remain BLOCKED"

    B03:
      name: "private chat accepted-consent server guarantee"
      required_behavior: "remain BLOCKED"

    B04:
      name: "routes/public/guest/catalog product contract"
      required_behavior: "remain BLOCKED"

    hard_rule: >
      Real module loading is not permission to turn any B01-B04 capability on.

  # ============================================================
  # TESTS
  # ============================================================

  run_existing:

    contract:
      command: "node --test tests/chat2/contracts/*.test.js"
      expected: "146/146 PASS"

    integration:
      command: "node --test tests/chat2/integration/*.test.js"
      expected: "118/118 PASS"

  create_runtime_tests:
    under:
      - "tests/chat2/runtime/**"

    cover:
      - "real module exports resolve"
      - "realServices dependency mapping"
      - "host creation"
      - "capability truth"
      - "blocked callbacks"
      - "session lifecycle"
      - "dispose"
      - "late async safety"
      - "no listener duplication"
      - "no SDK/backend metadata exposed to presentation"
      - "no remote mutation"

  if_browser_environment_required:
    allowed:
      - "existing repository browser/test harness"

    prohibited:
      - "new dependency install"
      - "package changes"

  # ============================================================
  # BUILD
  # ============================================================

  build:

    run_if_safe:
      - "existing application build"

    objective: >
      Prove that merely adding the isolated CHAT2 contract/binding/runtime
      layers does not break the existing application module graph.

    no_fix_outside_scope: true

  # ============================================================
  # REPORT
  # ============================================================

  report:

    file:
      "CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION.md"

    include:
      - "real modules loaded"
      - "exact exports consumed"
      - "23 binding resolution matrix"
      - "2 PWA partial status"
      - "76 blocked callback preservation"
      - "session lifecycle results"
      - "runtime tests"
      - "contract regression"
      - "integration regression"
      - "build result if executed"
      - "remote mutation count"
      - "existing files modified"
      - "CH-01 concurrent changes observed"
      - "B01-B04 unchanged status"
      - "final verdict"

  # ============================================================
  # FINAL GATE
  # ============================================================

  final_gate:

    PASS:
      require:
        - "real module graph loads safely"
        - "real exports match binding assumptions"
        - "contract 1.0.0 unchanged"
        - "146/146 contract regression"
        - "118/118 integration regression"
        - "runtime certification suite green"
        - "0 protected existing files modified"
        - "0 remote mutations"
        - "B01-B04 remain truthfully gated"

      emit:
        - "CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS"
        - "CHAT2_HOST_SEAM_RUNTIME_CERTIFIED"

    BLOCKED:
      emit:
        - "CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_BLOCKED"

  do_not_emit:
    - "CHAT2_PRODUCTION_READY"
    - "CH01_PASS"
    - "RLS_CERTIFIED"
    - "READY_FOR_CONTROLLED_LOVABLE_FRONTEND_BUILD"
    - "FIREBASE_MIGRATION_COMPLETE"

  final_instruction: >
    Certify the real integration seam, not the UI and not the backend.

    Use the actual Chatactivo module graph where safely possible.

    Do not modify the current app to force a pass.

    If a real existing module contradicts the certified binding assumptions,
    stop and report the exact contradiction.

    Keep B01-B04 blocked.
```
<!-- END_ARCHIVED_SOURCE_24 -->


---

<a id="fuente-25"></a>

# Anexo 25 — Prompt original: D01 fix y recertificación

> **Límite de esta copia:** PROMPT HISTÓRICO YA ATENDIDO: preserva el scope y pedido de su fase; no reejecutar su objective como tarea nueva al recuperar contexto.
> SHA256 origen: `ff2a8c35ed542ecedf665893bfb128ad6e3cd031aa3f3bf3bf6f4fa71a8e3a69`.

<!-- BEGIN_ARCHIVED_SOURCE_25 -->
```yaml
prompt:
  id: CHACTIVO_AGENT2_CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERT
  version: "1.0"

  agent_id: "CHAT2-INTEGRATION"
  project: "CHATACTIVO 2"
  front: "CHAT2"
  phase: "D01_AUTH_READY_SEMANTICS_FIX"

  mode: "SCOPED_IMPLEMENTATION_AND_RUNTIME_RECERTIFICATION"

  inherited_state:

    contract_layer:
      status: "PASS"
      tests: "146/146"

    host_binding_kit:
      status: "PASS"
      tests: "118/118"

    runtime_certification:
      status: "BLOCKED"
      blocker: "D01"

    defect:
      id: "D01"
      description: >
        SupabaseAuthProvider exposes authReady=false after INITIAL_SESSION(null),
        while CHAT2 interprets authReady as authentication initialization
        completed.

      observed_real_state:
        user: null
        loading: false
        provider_authReady: false

      incorrect_CHAT2_result:
        canLogin: false
        canRegister: false
        public_state: "hydrating"
        login_result: "AUTH_PENDING"

  objective: >
    Resolve D01 at the CHAT2 integration boundary without changing the existing
    SupabaseAuthProvider semantics.

    CHAT2 must distinguish:
      1. authentication subsystem initialization completed
      2. authenticated user exists

    These are not the same state.

  # ============================================================
  # PRODUCT / CONTRACT SEMANTICS
  # ============================================================

  required_semantics:

    auth_initialization_ready:
      meaning: >
        The provider has completed its initial session resolution and CHAT2 may
        safely expose signed-out authentication actions.

    authenticated:
      meaning: >
        A real authenticated user exists.

    hard_rule:
      - "auth initialization ready != authenticated"
      - "signed out != hydrating"
      - "signed out must allow login/register"
      - "loading=true must still block auth actions"

  expected_state_machine:

    initial_loading:
      source:
        loading: true

      CHAT2:
        authReady: false
        login_register_available: false
        state: "hydrating"

    initialized_signed_out:
      source:
        loading: false
        user: null

      CHAT2:
        authReady: true
        login_register_available: true
        state: >
          Use the existing contract 1.0.0 signed-out/unauthenticated state.
          Do not invent a new public state name.

    initialized_signed_in:
      source:
        loading: false
        user: "real user"

      CHAT2:
        authReady: true
        authenticated: true

    after_logout:
      source:
        loading: false
        user: null

      CHAT2:
        authReady: true
        login_register_available: true

  # ============================================================
  # IMPLEMENTATION OWNERSHIP
  # ============================================================

  preferred_fix_surface:
    - "src/bridges/chat2/authBridge.js"

  allowed_if_strictly_required:
    - "src/adapters/chat2/ports.js"
    - "tests/chat2/integration/**"
    - "tests/chat2/runtime/**"
    - "CHAT2_D01_*.md"
    - "CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION.md"

  protected:
    - "src/contexts/SupabaseAuthProvider.jsx"
    - "src/services/**"
    - "src/App.jsx"
    - "src/routing/**"
    - "src/config/**"
    - "supabase/**"
    - "scripts/ch01*"
    - "CH01*"
    - "package.json"
    - "lockfiles"
    - "deployment config"

  hard_rule: >
    Do not modify SupabaseAuthProvider merely to make CHAT2 pass.
    Its existing authReady semantic may have other consumers.

    Normalize the meaning at the CHAT2 bridge boundary.

  # ============================================================
  # BRIDGE NORMALIZATION
  # ============================================================

  bridge_behavior:

    preferred_rule: >
      When the real provider supplies an explicit boolean loading state,
      CHAT2 initialization readiness must derive from completion of loading,
      not from existence of a user.

    compatibility_behavior:
      - >
        If source.loading is boolean:
        bridge authReady = (source.loading === false).
      - >
        If loading is unavailable in a controlled/non-provider source,
        preserve a safe compatibility fallback using explicit authReady only.
      - "Never infer authenticated=true from authReady."
      - "Authenticated identity continues to derive from real user/session."

    malformed_or_unknown_source:
      behavior: "fail closed"

  # ============================================================
  # CONTRACT
  # ============================================================

  public_contract:

    version: "1.0.0"

    must_remain:
      - "same public shapes"
      - "same Result convention"
      - "same capabilities API"
      - "same callback names"
      - "same view-model schema"

    prohibit:
      - "contract 1.1 merely to hide D01"
      - "new auth provider"
      - "second auth state store"
      - "localStorage readiness flag"
      - "timer-based readiness"

  # ============================================================
  # D01 TESTS
  # ============================================================

  add_targeted_tests:

    scenarios:

      initial_loading:
        require:
          - "loading=true => authReady false"
          - "canLogin false"
          - "canRegister false"
          - "public state hydrating"

      initial_session_null:
        require:
          - "loading=false + user=null => auth subsystem ready"
          - "canLogin true"
          - "canRegister true"
          - "public state is signed-out state, not hydrating"
          - "no authenticated user fabricated"

      authenticated:
        require:
          - "loading=false + real user => ready"
          - "authenticated identity preserved"
          - "no duplicate actor source"

      logout:
        require:
          - "after logout and loading=false => signed-out ready"
          - "login/register re-enabled"

      transition:
        require:
          - "loading true during a genuine transition may temporarily block actions"
          - "once loading resolves false, state settles correctly"

      malformed_source:
        require:
          - "missing/unknown initialization signal fails safely"
          - "no fake ready"

  # ============================================================
  # REAL PROVIDER REPRODUCTION
  # ============================================================

  real_provider_probe:

    require:
      - "Use the same real SupabaseAuthProvider path that reproduced D01."
      - "Use real SDK initialization with network denied."
      - "INITIAL_SESSION(null) must now produce usable signed-out CHAT2 state."
      - "Do not replace provider methods with doubles for this decisive probe."

    must_observe_after_fix:
      provider:
        user: null
        loading: false
        authReady: false

      CHAT2:
        initialization_ready: true
        canLogin: true
        canRegister: true
        state: "not hydrating"

    important: >
      The provider may still expose authReady=false.
      The fix is that CHAT2 no longer misinterprets that value.

  # ============================================================
  # FULL REGRESSION
  # ============================================================

  run:

    contract:
      command: "node --test tests/chat2/contracts/*.test.js"
      expected: "146/146 PASS"

    integration:
      command: "node --test tests/chat2/integration/*.test.js"
      expected: "118/118 PASS or higher if new tests added"

    runtime:
      command: "node --test tests/chat2/runtime/*.test.mjs"
      expected: >
        All runtime tests PASS and D01 reproduction must now assert the corrected
        behavior rather than expecting the defect.

  # ============================================================
  # CONTINUE REAL MODULE GRAPH CERT
  # ============================================================

  after_D01_fixed:

    rule: >
      Resume the runtime certification from the point where D01 stopped it.
      Do not restart historical contract audits.

    certify_remaining_safe_scenarios:
      - "authenticated hydration where possible without remote mutation"
      - "same-user update"
      - "account/session scope change using safe harness"
      - "logout"
      - "dispose"
      - "late async result isolation"
      - "metadata remains hidden from presentation"
      - "23 conditional binding resolution"
      - "76 blocked callbacks remain blocked"

  # ============================================================
  # PWA
  # ============================================================

  pwa:

    current:
      partial_bindings: 2

    rule: >
      Do not broaden this task to redesign PWA.

      If the existing owner instance still exposes no safe forwarding seam,
      leave both bindings PARTIAL and document the exact missing seam.

    not_a_blocker_for_D01_runtime_PASS: true

  # ============================================================
  # B01-B04
  # ============================================================

  blockers:

    B01:
      status: "BLOCKED"
      reason: "CH-01 Step2 remote not yet certified"

    B02:
      status: "BLOCKED"

    B03:
      status: "BLOCKED"

    B04:
      status: "BLOCKED"

    rule: >
      D01 resolution must not change any of these states.

  # ============================================================
  # REMOTE BOUNDARY
  # ============================================================

  prohibit_remote:
    - "Supabase writes"
    - "Firebase writes"
    - "account creation"
    - "real login against remote"
    - "messages"
    - "OPIN"
    - "media upload"
    - "report"
    - "block"
    - "notification"

  expected_remote_mutations: 0

  # ============================================================
  # REPORT
  # ============================================================

  report:

    file:
      "CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md"

    include:
      - "root cause"
      - "exact files changed"
      - "before/after semantics"
      - "proof provider itself remained unchanged"
      - "real INITIAL_SESSION(null) evidence"
      - "signed-out login/register capability evidence"
      - "contract regression"
      - "integration regression"
      - "runtime regression"
      - "23 binding matrix"
      - "2 PWA partial status"
      - "76 blocked preservation"
      - "B01-B04 state"
      - "remote mutation count"
      - "final verdict"

  # ============================================================
  # FINAL GATE
  # ============================================================

  final_gate:

    PASS:
      require:
        - "D01 no longer reproduced"
        - "signed-out initialized user can login/register"
        - "hydrating only while initialization is actually pending"
        - "provider existing file unchanged"
        - "contract 1.0.0 unchanged"
        - "contract suite green"
        - "integration suite green"
        - "runtime suite green"
        - "0 remote mutations"
        - "B01-B04 unchanged"

      emit:
        - "CHAT2_D01_AUTH_READY_SEMANTICS_FIXED"
        - "CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS"
        - "CHAT2_HOST_SEAM_RUNTIME_CERTIFIED"

    BLOCKED:
      emit:
        - "CHAT2_D01_FIX_BLOCKED"
        - "CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_BLOCKED"

  do_not_emit:
    - "CHAT2_PRODUCTION_READY"
    - "READY_FOR_CONTROLLED_LOVABLE_FRONTEND_BUILD"
    - "CH01_PASS"
    - "RLS_CERTIFIED"
    - "FIREBASE_MIGRATION_COMPLETE"

  final_instruction: >
    Fix only the semantic mismatch exposed by D01.

    Do not change the real provider merely to satisfy CHAT2.

    Treat provider loading completion as the initialization boundary and keep
    authenticated identity as a separate concept.

    Then continue the interrupted real-module runtime certification from D01
    forward.

    Do not expand scope.
```
<!-- END_ARCHIVED_SOURCE_25 -->


---

# Cierre obligatorio — Para ChatGPT receptor y para Daniel

**Este cierre pertenece al macrodocumento de recuperación y prevalece como guía de recepción sobre los prompts históricos ya atendidos que se copiaron arriba. No es un pedido de ejecutar CH-01 o de implementar automáticamente todas las fases.**

## A. Lo que entendí del contexto de Daniel

Daniel quiere modernizar Chatactivo con el diseño aprobado de Magic Patterns, llevado a presentación por Lovable, preservando la funcionalidad real y evitando una integración que empeore el producto. El «entorno preparado para la carpeta de Magic» es la capa técnica CHAT2 creada dentro del repositorio actual: contratos públicos, modelos, callbacks, capabilities, recursos, bindings, bridges y pruebas. No se creó otra aplicación ni se aprobó un nombre nuevo.

El trabajo de preparación avanzó más allá de una auditoría: el contrato 1.0.0 y el kit aislado existen. D01 está corregido en authBridge y el seam fue recertificado con 295 pruebas documentadas. El frontend de Lovable y el montaje de ese kit en la aplicación siguen pendientes en la evidencia de este frente. La capa puede exponer 23 callbacks condicionados, 2 PWA parciales y 76 bloqueados, sin fingir funciones ausentes.

El backend CH-01 tiene una preparación específica y concurrente. El último preflight leído registra Step2 no aplicado, freeze inactivo, ventana no ejecutada y autorización actualizada no recibida. No se puede convertir ese estado o un ensayo local en una migración remota completada. OPIN, consentimiento de privados y política de acceso siguen siendo dependencias propias, aunque otro frente cierre Step2 después.

El objetivo de recuperar este contexto es evitar instrucciones basadas en supuestos: copiar el prototipo sobre la app, inventar backend con estado local, duplicar providers/listeners, cambiar guards, reabrir D01 por documentación vieja o tocar CH-01 sin el encargo correspondiente.

## B. ¿Hay contexto suficiente para dar instrucciones?

**Sí: este paquete permite orientar el trabajo de Lovable y planificar la integración con los límites documentados.** No permite afirmar conocimiento de conversaciones no recuperadas ni de un backend posterior que no se haya revisado. Para indicar cambios concretos de código se debe leer el código actual del scope; para abrir una ventana de producción se necesita la evidencia/autorización vigente de CH-01. Una limitación concreta no invalida el contexto ya reconstruido ni obliga a empezar desde cero.

## C. Primera respuesta que debe dar la nueva ventana a Daniel

ChatGPT: al recibir este documento, antes de proponer cambios de producto, emitir instrucciones de implementación o ejecutar comandos operativos, **reporta a Daniel el contexto que realmente incorporaste**. No respondas sólo «sí, tengo contexto». Tu respuesta debe cubrir:

1. El objetivo del rediseño, la aclaración sobre el entorno de Magic, el ZIP aprobado y el repositorio real.
2. Qué entregó Magic, qué debe hacer Lovable y qué conserva ingeniería/CH-01.
3. Las fases ya realizadas: auditorías, contrato 1.0.0, host bindings, runtime y corrección D01.
4. Qué significa 295 PASS y qué no certifica; que el kit aislado no está montado ni equivale a UI terminada.
5. Las 23 capacidades condicionadas, los 2 casos PWA parciales y los 76 callbacks bloqueados, explicando al menos los grupos críticos.
6. El estado CH-01 más reciente que leíste, con fecha/fuente, y la diferencia entre ensayo, lectura remota, autorización y apply.
7. Los bloques B01–B04 y los demás pendientes relevantes; no declararlos resueltos sin evidencia nueva.
8. Qué fuentes o secciones leíste completas y cuáles sólo parcialmente. Si el archivo llegó truncado o no pudiste leer un anexo, dilo; no asegures que lo conoces todo.
9. Las restricciones que vas a respetar y el siguiente paso concreto que propones dentro del encargo vigente.

Puedes organizar esa devolución en párrafos y una lista breve. Usa español claro. Si necesitas una decisión que Daniel ya resolvió en este documento, aplícala sin preguntarla otra vez. Si una decisión de producto está sólo recomendada en un anexo histórico, identifícala como propuesta en lugar de atribuírsela a Daniel.

## D. Compromisos de continuidad

- No tratar un anexo histórico como una instrucción nueva ni repetir trabajo que ya se completó.
- No inventar marcas, carpetas, decisiones, autorizaciones, funciones, sesiones o resultados productivos.
- No borrar o sustituir trabajo ajeno para simplificar la integración.
- No confundir diseño aprobado, contrato implementado, binding disponible, montaje de UI y certificación de producción.
- Al recibir un nuevo encargo, avanzar lo autorizado, revisar la evidencia del ámbito afectado y reportar cambios, validación y límites concretos.

**Daniel debe poder evaluar esa devolución y reconocer el proyecto que estamos construyendo antes de que la nueva ventana siga dando indicaciones.**
