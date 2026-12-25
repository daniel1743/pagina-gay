# CHACTIVO V2 — Lovable Handoff and Integration Contract

Owner: Daniel. Encargo `CHACTIVO-V2-LOVABLE-FIRST-INTEGRATION-STRATEGY` 1.0. Fecha: 20-10-2026, America/Santiago. Estrategia: **LOVABLE_FIRST_CODEX_INTEGRATION**. Contrato de producto AF1 `2.0.0-design`; materialización local de interfaces `2.0.0-design.1`, todavía de diseño. Este es el único informe maestro nuevo del encargo.

## 1. Resultado y alcance

**El entorno de recepción y el paquete para Lovable están preparados. Lovable construirá el frontend V2; Codex integra y certifica después de la entrega revisada y el SIG explícito de Daniel.** No se reconstruyó la UI V2 ni se portaron componentes de V1. Los contratos locales no afirman implementar endpoints.

Se emiten, limitados a esta preparación: **CHACTIVO_V2_LOVABLE_PACKAGE_READY**, **CODEX_RECEIVING_ENVIRONMENT_READY**, **READY_FOR_OWNER_TO_SEND_TO_LOVABLE**. No se emiten `V2_BACKEND_CONTRACTS_READY`, `LOVABLE_FUNCTIONAL_WIRING_READY` ni `PRODUCTION_READY`. Entrega Lovable recibida=NO; revisión de esa entrega=NO; SIG=NO; integración canónica=NO; envío a Lovable=NO.

La nueva estrategia sustituye como trabajo activo la preparación B01 pendiente. B01 conserva su packet independiente y no se ejecutó aquí. Step2 sigue aplicado y aceptado; no repetir Window A, Step2 ni su rollback. La captura AF2 permanece cerrada para su corte; los gaps de implementación no reabren G-CATALOG ni bloquean construir presentación contra interfaces.

## 2. Autoridad, evidencia y fuente visual

| Materia | Autoridad / límite |
| --- | --- |
| Visual | Magic/Patterns aprobado y posterior implementación Lovable aprobada. Conservar jerarquía, navegación, Inter y tokens claro/oscuro. |
| Producto | AF1 2.0.0-design y decisiones de Daniel incorporadas en este encargo. |
| Estado físico | AF2: captura del owner del 20-10-2026 21:39:55.328950 UTC, catálogo PASS. No certifica runtime ni configuración Auth/Edge. |
| Seguridad e integración | Ingeniería/Codex; cambios mediante packets delimitados y contratos certificados por vertical. |
| Producción | Gates específicos de Daniel; preparar no equivale a publicar. |

El ZIP solicitado no existe actualmente bajo el nombre `be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip` en Downloads. Se encontró **la misma secuencia de bytes** en `C:/Users/Lenovo/Downloads/nueva interfaz de chactivo.zip`. SHA-256 comprobado: `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730`. Contiene 159 entradas ZIP, **133 archivos** y 26 directorios; rutas inspeccionadas sin traversal. Se copió intacto a [magic-approved.zip](v2-integration/reference/magic-approved.zip), sin ejecutar ni montar sus providers. No es una sustitución por una versión parecida.

Se verificaron `src/App.tsx`, `src/index.css`, tokens y package del ZIP. Magic usa React/TSX, Router 6 y Vite 5; V1 usa JSX, Router 7 y Vite 4. Sus manifests no se mezclan. El ZIP contiene Session/Social/Prototype providers, fixtures y simulaciones que sólo sirven como referencia de diseño. Sus roles, fotos, publicaciones, timers y recibos no son datos de producto ni permiso servidor.

Fuentes de continuidad incluidas en el paquete: [AF1](CHACTIVO_V2_ARCHITECTURE_FREEZE_AND_LOVABLE_READINESS_V2.md) y [AF2 final](CHACTIVO_V2_AF2_FINAL_PHYSICAL_RECONCILIATION_REPORT.md). Sus archivos históricos no se modifican. No se incluyen dumps físicos, CSV privados ni archivos `.env` reales.

## 3. Entorno de recepción y contenido del paquete

[v2-integration](v2-integration/README.md) es un paquete local independiente, sin UI ni backend alternativo. No lo importa el grafo V1. Tiene su propio package/lock/tsconfig, sólo TypeScript como herramienta de desarrollo y cero dependencias runtime. No se instalaron dependencias ni se cambió el package/lock de V1; se generó únicamente el lock del paquete nuevo mediante npm con scripts deshabilitados.

| Ruta | Función |
| --- | --- |
| `src/models.ts` | DTOs, Result, Resource, paginación, reglas y capabilities públicos. |
| `src/ports.ts` | 70 operaciones tipadas de cliente y contrato subscribe/status/error/unsubscribe. No son nombres de RPC. |
| `src/runtime.ts` | Adaptador indisponible; errores sanitizados, control de scope y validaciones parciales. Cero llamadas remotas. |
| `capabilities.json` | 96 entradas: 70 operaciones, nueve modos/streams adicionales y 17 capacidades excluidas; todas disponibles=false. |
| `environment-manifest.json`, `.env.example` | URL pública exacta y placeholder de anon key; sin valores de credenciales. |
| `tests/` | Ocho pruebas runtime locales y comprobaciones de tipos contra entradas peligrosas. |
| `reference/` | ZIP aprobado intacto y manifiesto de sus 133 archivos. |
| `seo/route-transition.json` | 113 declaraciones de rutas V1 y redirects de configuración local; propuestas sin aplicar. |
| `incoming/` | Reservada para recibir la futura fuente Lovable; vacía salvo `.gitkeep`. |
| `approved/` | Reservada para una copia aprobada tras SIG; vacía salvo `.gitkeep`. |

El archivo distribuible se genera en `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-lovable-20261020/CHACTIVO_V2_LOVABLE_PACKAGE.zip`. Contiene este maestro, los dos documentos de autoridad y `v2-integration/`, excluyendo builds, node_modules, carpetas de intake y cualquier `.env` real. Incluye `PACKAGE_MANIFEST.json` con hash por archivo; su propio hash se publica aparte en `CHACTIVO_V2_LOVABLE_PACKAGE.zip.sha256`. El manifiesto no se hashea recursivamente a sí mismo. El ZIP Magic incluido sigue intacto y es sólo material de referencia.

Daniel puede adjuntar ese paquete y copiar íntegramente la última sección de este maestro a Lovable. No se envía automáticamente ni se publica el contenido. Si la interfaz receptora requiere descomprimir el ZIP exterior, adjuntar el Magic interior y los archivos de contrato/documentación sin mezclar sus respectivos proyectos.

## 4. Contrato de producto congelado

V2 es una aplicación nueva y paralela. Marca **Chactivo**, dominio **chactivo.com**. Supabase Auth, Database, Storage y Realtime son los únicos servicios de runtime del dominio de aplicación. Firebase sólo puede ser fuente temporal para migración legacy necesaria; no SDK, fallback ni dual write permanente en V2. No hace falta terminar la migración del frontend V1 para construir V2.

Login obligatorio; ninguna cuenta invitada o Auth anónima puede ser miembro elegible. Una sesión registrada tampoco acredita onboarding completo. Foto obligatoria sin omitir: sólo procesamiento servidor y foto vigente ready permiten completar. Avatar metadata, un upload del browser o un booleano local no acreditan el requisito. Recovery, legales, logout y bootstrap propio siguen accesibles según contexto; negocio de terceros requiere elegibilidad servidor.

La foto normal es un derivado desenfocado generado por servidor. Original privado, nunca descargado para aplicar blur CSS. Reveal se solicita, concede y revoca por viewer y versión de foto. La intención explícita de abrir el original usa un puerto autenticado de bytes fresco; granted no revela automáticamente todas las imágenes. Block, revoke, logout y nueva foto invalidan futuras entregas/handles/cachés según contrato. Una candidata fallida no reemplaza la foto válida. No se promete retirar una captura que el destinatario ya descargó.

OPIN histórico conserva valor propio: un post o comentario sin cuenta actual vinculada puede leerse y admitir comentarios/replies, likes, reacciones y favoritos por miembros actuales autorizados. **Reclaim no es requisito del MVP.** Autor histórico sin vínculo: nombre histórico permitido, etiqueta «Publicación histórica», sin perfil, request, chat, presencia o intención actual inventados. No equivale a cuenta borrada, anónima, fake o sancionada. Un comentario actual bajo ese post tiene su propia cuenta y sus propias capabilities; no hereda las del autor histórico. Histórico cerrado/oculto o viewer no elegible no recibe permisos de interacción automáticamente.

OPIN live exige autor Supabase canónico real y snapshot seguro servidor. Perfil/contacto según privacidad, blocks, disponibilidad y capabilities; un UUID presente no concede un botón. Abrir chat privado exige conversación consentida accesible; contactar sin relación existente inicia solicitud. **Sólo la aceptación legítima habilita relación y envío**, no una membresía o fila accepted editable por cliente ni el factory directo actual.

Históricos elegibles van a tablas canónicas `opin_posts/opin_comments`, con atribución/procedencia/archivo/replies extendidos por ingeniería. Sin v2_opin, usuarios/perfiles ficticios ni cambios de fechas para parecer actividad reciente. Seeds en cuarentena; expirados elegibles como archivo sin reactivar intención; huérfanos sin padre inventado; reacciones no atribuibles no crean actores. Los antiguos conteos 265/470/8/18/241 son baseline heredada, no datos actuales o fixtures a cargar.

MVP: Ahora, OPIN, Chat, Personas, Perfil, Auth/onboarding/foto/reveal, notificaciones, privacidad y seguridad básica. Fuera de este encargo/MVP: verificación paga/selfie/documentos, forum, eventos, rewards, gaming, featured ads, push externo y álbum social. Typing, sesiones por dispositivo, borrado de cuenta, favoritos/follow de personas y admin del prototipo no se prometen sin soporte propio. Guardar OPIN no es seguir una persona.

## 5. Rutas y composición visual

| Ruta V2 propuesta | Página / acceso |
| --- | --- |
| `/` | Landing pública de producto; no publica datos de negocio. |
| `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`, `/auth/callback` | Presentación Auth, callback/recovery con resultados reales cuando se certifiquen. Sin success simulado. |
| `/legal/:slug` | Términos, privacidad, normas vigentes; no inventar textos legales aprobados. |
| `/incorporacion`, `/incorporacion/foto` | Bootstrap propio, requisitos/consentimientos/foto/progreso/retry; sin saltar foto. |
| `/ahora` | Resumen con estados independientes por sección, sin contadores fixture. |
| `/opin`, `/opin/:opinId`, `/opin/new` | Feed live/archivo, detalle/comentarios/replies y compositor; sólo miembro elegible para negocio. |
| `/chat/salas`, `/chat/salas/:threadId` | Catálogo y sala real autorizada. |
| `/chat/privados`, `/chat/privados/:threadId`, `/chat/solicitudes` | Inbox/hilo consentido y solicitudes entrantes/salientes. |
| `/personas`, `/u/:personId`, `/perfil` | Discovery autorizado, tercero permitido y perfil propio. |
| `/notificaciones`, `/ajustes/:section` | Notificaciones propias y ajustes/privacidad confirmados. |
| `*` | 404 visible; Codex certificará también el HTTP 404 al alojar. |

Cinco destinos primarios exactos: **Ahora / OPIN / Chat / Personas / Perfil**. Notificaciones y ajustes son secundarios. Una instancia de router, provider Auth y tema por V2; un store/listener por scope de cada recurso. Deep links preservan intención de retorno interna validada; no open redirect por query. No montar admin o galería interna en producción por venir en Magic. `/chat` puede resolver a `/chat/salas`; no cambia la autorización.

Conservar estructura, jerarquía, tokens y componentes visuales de Magic. Mobile first a 360/390/768/1024/1440, claro/oscuro, zoom 200%, safe areas, reduced motion y teclado móvil con composer visible. Hilo móvil ocupa el espacio útil; lista, shell o bottom nav no lo tapan. Modales: foco atrapado y retornado, labels, teclado y scroll. Formularios mantienen draft ante error; estados loading/error/empty/denied/pendiente son distinguibles y accesibles. Foto histórica neutra no representa una nueva cuenta.

## 6. Interfaces y semántica de estado

Las definiciones compilables están en [models.ts](v2-integration/src/models.ts) y [ports.ts](v2-integration/src/ports.ts); se reproducen en la última sección para que el prompt sea autónomo. `OpinPostVM` explicita el nombre del post de AF1 y añade `canLike`; comentario explicita `editedAt` nullable. No cambia el contrato remoto ni declara funciones existentes.

`Result<T>` sólo permite éxito con payload validado. false, undefined, `{error}`, respuesta malformada o mutación no confirmada son errores; nunca lista vacía o éxito. `Resource<T>` conserva idle/loading/populated/empty/error con scope; denied y not-ready se expresan por códigos de error y disponibilidad, no vaciando la colección. Empty sólo tras una lectura exitosa validada sin elementos. Page usa cursor opaco y límite de ProductRules disponible, sin suponer tamaños de página o TTL arbitrarios.

Cada mutación usa `clientMutationId` estable en retry; mensajes además `clientId`. No reintentar automáticamente con un ID nuevo, no convertir optimistic UI en confirmación durable. Igual ID con distinto payload debe ser CONFLICT servidor. Operaciones de like/reaction/save expresan estado deseado; varias reacciones por actor están permitidas por la PK actual y `myReactions[]`.

Los puertos reciben `scopeRevision` y AbortSignal para aislar respuestas; la revisión no es JWT ni permiso. Al cambiar actor/elegibilidad/relación/foto se cancelan pendientes, limpian stores/canales/DOM/blob URLs y descartan respuestas viejas. El adapter Auth guarda tokens según su contrato SDK certificado, nunca en DTO, logs o fixtures. `AuthSession.status=eligible` vendrá de la decisión servidor, no de props o session != null.

La UI intersecta disponibilidad certificada **de todas las capacidades requeridas** (operación, modo histórico o media, stream), capabilities por entidad y scope actual. Así, `opin.list` no habilita modo histórico por sí sola, ni `privateChat.send` habilita adjuntos sin media certificado. Un `canStartPrivateChat` abre un conversationId consentido, nunca un factory por target. El servidor vuelve a autorizar cada operación aunque la UI tenga un true.

Subscribe es explícito: devuelve Result<Subscription>, estado de conexión, eventos de invalidación/Auth y canal de error. Un stream indisponible devuelve error inmediato; no devuelve un unsubscribe ficticio que parezca canal conectado. Reusar publicación existente, invalidar/releer autorizadamente, dedup por IDs/revisiones, limpiar al logout; una campana y una página no duplican el canal. Entrega/lectura se confirma por rango real, nunca por timer o abrir una vista.

El adapter incluido **siempre devuelve BACKEND_NOT_READY**, o SESSION_CHANGED si está abortado. Su función es permitir composición visual honesta sin red; no es mock de backend exitoso. El manifiesto estático puede mostrar funciones pendientes sin llamar `app.getAvailability` inexistente. Los helpers de validación incluidos son parciales; cada futuro adapter remoto necesita decoder completo, transporte exacto y evidencia. Los DTO excluyen email ajeno, legacy IDs, hashes de procedencia, roles editables, `in_private_with`, Storage paths y originalUrl.

## 7. Matriz de disponibilidad y mapping físico

**CERTIFIED_AVAILABLE: ninguna capacidad remota de negocio V2 en este corte.** AF2 certificó catálogo, no journeys V2. Las certificaciones CH-01 de V1 y la existencia de Auth/SDK/tablas son antecedentes, no evidencia suficiente del contrato nuevo. La preparación estática de rutas/estados sí puede avanzar.

| Grupo de capacidades | Clase actual | Base física y gap antes de conectar |
| --- | --- | --- |
| Auth estado/login/registro/logout/recovery, stream Auth | AVAILABLE_AFTER_BOUNDED_FIX | Supabase Auth existe; provider V2, confirmación/callback/allowlist/recovery/Result y cleanup pendientes. |
| Availability y ProductRules/PhotoRules | NOT_IMPLEMENTED_YET | No endpoint/versionado certificado; no inferir reglas de defaults. |
| Onboarding/eligibilidad | NOT_IMPLEMENTED_YET | Settings/perfil existen, faltan recibos protegidos, requisitos y relación foto ready. |
| Perfil propio/tercero/patch | AVAILABLE_AFTER_BOUNDED_FIX | profiles; proyección/allowlist, profile_visible, blocks, foto y elegibilidad por reparar. |
| Personas | NOT_IMPLEMENTED_YET | No proyección pública de producto; necesita audiencia/discovery/foto segura. |
| Ahora | NOT_IMPLEMENTED_YET | Agregación y estados por sección sin puerto certificado. |
| OPIN live/lista/comentario/like/reaction/save | AVAILABLE_AFTER_BOUNDED_FIX | Tablas canónicas y PK útiles; RLS/ACL/actor/body/snapshot/counters/reglas/foto por reconciliar. |
| OPIN histórico y replies | NOT_IMPLEMENTED_YET | author_id NOT NULL; sin snapshot/origin/ledger/ejes archivo/discusión/reply/import. Reclaim sigue no bloqueante. |
| Requests list/send/respond/cancel | AVAILABLE_AFTER_BOUNDED_FIX | private_requests/RPC existentes; rechazo vs CHECK, 300/500, prefs/locks/DML/transiciones; listado/cancel sin mapping certificado. |
| Conversaciones/mensajes/receipts | AVAILABLE_AFTER_BOUNDED_FIX | B01, helper 1 arg/left_at y B03; author_id omitido, conflicto parcial/payload, reply/media/contexto, DML directo. |
| Salas/mensajes/reactions/receipts | AVAILABLE_AFTER_BOUNDED_FIX | Tablas existentes; policies PUBLIC true y audiencia/actor/elegibilidad por corregir. |
| Presencia lease/heartbeat | NOT_IMPLEMENTED_YET | room_presence no aporta ese puerto; OR de lectura, prefs/TTL y pareja privada inseguros. |
| Notificaciones | AVAILABLE_AFTER_BOUNDED_FIX | FK recipient a users legacy, INSERT público y patch amplio; productor servidor/is_read/store únicos pendientes. |
| Preferencias | AVAILABLE_AFTER_BOUNDED_FIX | user_preferences explícita; allowlist, persistencia y enforcement en otras lecturas pendientes. |
| Block/report | AVAILABLE_AFTER_BOUNDED_FIX | blocks/reports; cascadas atómicas, targets y resúmenes sin notas por certificar. |
| Foto/proceso/variantes/bytes/reveal | NOT_IMPLEMENTED_YET | media_objects + user-media privado son base; contrato físico/servicio nuevo todavía ausentes. |
| Streams negocio ya publicados | AVAILABLE_AFTER_BOUNDED_FIX | Reusar ocho tablas; publicación no prueba permisos/delivery/revocación/cleanup. |
| Streams requests/reveal | NOT_IMPLEMENTED_YET | No publicados/ningún canal certificado equivalente. |
| Guests/Firebase runtime y funciones excluidas | NOT_NEEDED_V2 | No reconstruir ni habilitar desde Magic. |

La clasificación AVAILABLE_AFTER_BOUNDED_FIX indica reutilización de sustrato tras trabajo delimitado, **no que un único hotfix baste para completar el grupo**. `capabilities.json` detalla las 70 operaciones y sus dependencias, más modos/streams/exclusiones. Todas tienen available=false y evidence=null; las excluidas usan UNSUPPORTED. Ningún nombre de puerto se interpreta como endpoint.

Mapping certificado de transporte V2: **cero**. Mapping físico observado, todavía no conectable:

- Perfiles: `profiles`, `profile_private_settings`, `user_preferences`. Los campos físicos no son un DTO seguro; `age_range` no es `age`, preferencias no son JSON genérico, role no es profile_role. Proteger todas las columnas de sistema, claves y decisiones servidor.
- OPIN: `opin_posts`, `opin_comments`, `opin_likes`, `opin_reactions`, `opin_saves`; `body` autoridad. Follows corresponde a publicación. FK autor actual a auth.users CASCADE no admite histórico sin cuenta ni retención objetivo. `record_opin_view` y profile_click necesitan audiencia/autorización; no invocarlos para aparentar progreso.
- Privados: `private_requests`, `conversations`, `conversation_members`, `private_messages`, `private_message_receipts`; helpers de uno/dos UUID y send_private_message de nueve argumentos. El factory `get_or_create_direct_conversation(uuid)` omite aceptación y respond lo llama antes de marcar accepted; ingeniería debe refactorizar atomicidad, no añadir un guard aislado. Authenticated conserva DML de private_messages; Step2 no lo revocó.
- Notificaciones: recipient FK a `public.users`, productor INSERT PUBLIC y dos campos read/is_read; no crear un espejo legacy para que pase una FK. Reconciliar a identidad canónica tras preflight de datos.
- Storage: sólo `user-media` privado, sin límite MIME/tamaño configurado; única policy observada refiere card-media ausente. chat-private exigido por RPC tampoco existe. No crear esos buckets para ocultar mismatches ni ofrecer upload como operativo.
- Realtime existente: messages, message_reactions, notifications, opin_posts, opin_comments, private_messages, private_message_receipts, room_presence. No agregar publicaciones duplicadas o listeners sin scope.

B01 sólo corrige recursión/anti-oráculo del helper dos argumentos. No certifica consentimiento, status, messages, onboarding o foto. La sobrecarga de un argumento y cualquier cambio compartido de privacidad son alcances separados. Un fallo accidental por constraint o recursión no constituye una barrera de autorización válida.

Ingeniería publicará por vertical: método→transporte exacto/columnas/firma, reglas versionadas, decoder, Result/errores, scopes y requisitos Auth, evidencia A/B/C/anon/anonymous/bootstrap y disponibilidad. Sólo entonces cambia classification a CERTIFIED_AVAILABLE con evidence verificable y se conecta. Ningún header V2 o flag cliente distingue permisos de V1/V2 ante el mismo rol RLS.

## 8. Entorno cliente y límites de Lovable

URL pública exacta: `https://uvggszuvxdrdbaaedqyr.supabase.co`. Variables: VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. El paquete sólo trae placeholder. La anon key pública real se configurará por canal de entorno aprobado cuando exista adapter certificado; no se pide pegar secretos en chat. `validatePublicEnvironment` restringe URL/role/ref de un JWT anon legacy y rechaza secret/service_role; no verifica su firma ni acredita permisos. Adoptar una publishable key nueva requiere ajustar explícitamente ese contrato, nunca pasar sb_secret como sustituto.

No service_role, PAT, DB password, Firebase keys, credencial de worker o SDK Admin en browser, bundle, ZIP o variables VITE. Formularios Auth no deben volcar password/email en telemetría. Callback/recovery necesita allowlist real, validar estado/retorno y no dar complete por query. No se escribe `.env` productivo ni se conecta a otro proyecto para evitar errores.

Lovable posee composición frontend, rutas, formularios y todos los estados visuales del MVP. Puede preparar adapters cliente contra estos puertos; sólo conecta capacidades expresamente certificadas. **Ahora todas están pendientes**, incluido Auth funcional. Pantallas se pueden revisar en un harness de diseño dev aislado y etiquetado; producción mantiene la indisponibilidad honesta. No usar un login fake para alcanzar negocio productivo.

Lovable no define schema, RLS, grants, SECURITY DEFINER, mapping de identidades, ledger histórico, elegibilidad, procesamiento foto o autorización de originales/reveal. No habilita Firebase, segundo backend, duplicación de tablas o service_role cliente. No genera migraciones para salvar un mock. No dispara B01/B03, SQL Editor, imports reales, despliegue o DNS por este prompt.

Estado local permitido: draft, selección, modal, pending, preferencias visuales transitorias claramente no confirmadas. Prohibido localStorage de identidad/permiso/confirmed messages/servidor online/foto ready; no éxito por timers, autorrespuestas, recibos inventados o fallback a fixtures offline. Tests/demos no entran en build productivo; fotos sintéticas no son miembros reales.

## 9. Contrato de retorno Lovable y SIG

Entregar carpeta de fuente completa con package.json, lock, tsconfig/config del bundler, index/entry, rutas/componentes/assets, adapters/ports, manifiesto de entorno sin keys, instrucciones exactas de build/typecheck/tests, lista de capacidades pendientes, archivos modificados respecto al prototipo y evidencia visual responsive/light-dark/accesibilidad. Añadir listado de licencias/origen de assets usados. Sin node_modules, builds como sustituto de fuente, secretos ni dumps. El frontend debe ser reproducible de forma aislada.

Versionar contra `2.0.0-design.1`. Lovable puede proponer extensiones tipadas de presentación, pero debe listarlas; no cambiar silenciosamente semántica/seguridad. Entregar errores/build limitations reales. No declarar pruebas A/B/C o foto/reveal reales por usar mocks. Fixtures sólo en entradas dev que no sean importadas por el entry productivo; comprobar también imports transitivos.

Flujo: Daniel aporta carpeta → Codex registra hash/procedencia en incoming y revisa fuente/deps/diferencias/secretos/visual/contratos → Daniel y ChatGPT revisan una entrega identificada → **Daniel da SIG explícito para esa entrega** → Codex copia/integra esa versión en approved y aplicación V2 aislada. Registrar quién/cuándo/hash/alcance de SIG. Un archivo llamado approved, un ZIP nuevo, silencio o build verde no equivale a SIG. No hay entrega ni SIG en esta fase.

## 10. Procedimiento Codex posterior a SIG

1. Fijar versión aprobada y backup/checkpoint local sin reset/stash destructivo. Importar sólo fuente V2 a ubicación aislada; mantener V1 funcionando hasta corte. Conservar visual aprobado y su lock; resolver diferencias con mínima intervención.
2. Inventariar rutas/providers/imports transitivos. Una instancia por scope de Auth/router/theme/stores; retirar fixtures, fake persistence y SDK Firebase/Admin del grafo productivo. No portar package/providers/servicios mixtos V1 por conveniencia.
3. Conectar verticales que ya tengan evidencia CERTIFIED_AVAILABLE. Traducir transporte real a DTO, reglas, callbacks/Result; restar disponibilidad del modo/subrecurso pendiente. Supabase único, sin fallback a V1 o éxito local. Lo pendiente continúa deshabilitado.
4. Cerrar backend pendiente por packets propios: preflight fresco de destino/definición/ACL/datos/dependencias, apply autorizado de alcance, ensayo y rollback específico que preserve writes nuevos. B01 congelado separado; después privacidad/protección, requisitos, status/B03/mensajes, pipeline/reveal, OPIN/ledger y members-only final según dependencias AF2. No usar SIG de frontend como autorización de cualquier migración.
5. Certificar build/typecheck/tests de delta y contratos, permisos A/B/C/anon/anonymous/bootstrap por HTTP/DML/RPC/Storage/realtime, segunda sesión de privacidad, recuperación Auth, idempotencia, scopes/cleanup, histórico real y bytes/revocación de foto. Pruebas locales del paquete actual no sustituyen esto.
6. Preparar beta/corte con writer freeze/delta/tombstones/importación autorizada aparte, rutas/SEO/SW, observabilidad y retorno que preserve escrituras V2. Volver UI a V1 no replica datos nuevos a Firebase; rollback Step2 no es rollback frontend.

Operaciones locales rutinarias y QA no productivo están autorizados. Requieren gate final específico: despliegue productivo, DNS/domain cutover, borrado destructivo, apagado Firebase, migración irreversible e importación histórica masiva con writes reales. No se solicita ninguno ahora.

## 11. Manifiesto SEO y cutover, todavía sin aplicar

Se inventariaron **113 declaraciones locales** de rutas en src/App.jsx (incluye aliases/slashes/dinámicas/*), redirects/rewrites de vercel.json, robots/sitemap y generador SEO local. No se inspeccionó tráfico, Search Console, hosting ni DNS desplegados. [route-transition.json](v2-integration/seo/route-transition.json) conserva una fila por declaración y los redirects existentes; los casos sin equivalencia acreditada quedan REVIEW, no se redirigen todos a home.

| Superficie | Propuesta / comprobación antes del corte |
| --- | --- |
| chactivo.com, marca y landing `/` | Conservar identidad y contenido público útil, canonical a la URL definitiva de cada página. No cambio de dominio ni trámite de cambio de dominio por reemplazar código. |
| `/es`, `/br`, `/mx`, `/ar`, locales, `/faq`, `/mas-30`, `/santiago`, `/global`, `/chat-gay-chile` | Mantener intención pública útil y metadata vigente con HTTP 200; revisión de contenido real, canonicals y equivalencias antes de decidir aliases. No prometer chat anónimo o exponer posts. |
| `/home`, `/inicio`, `/lobby` | 301 propuesto a `/ahora`, que conserva gate de sesión/noindex. |
| `/profile`, `/profile/:userId` | 301 propuesto a `/perfil` o `/u/:personId` sólo con mapping canónico validado. No inventar perfil de autor histórico. |
| `/auth`, normas y aliases FAQ | Mapping de `/entrar`/legales/FAQ, preservando callback/recovery y sólo returnTo interno validado. URLs de recovery con tokens nunca se registran o indexan. |
| `/opin`, posts/hilos/chat | Login-only servidor, sin snapshot público de negocio para SEO; noindex y fuera de sitemap. Noindex no reemplaza autorización. |
| Rooms/slugs/threads legacy | Resolver equivalencias reales y miembros antes de un 301; no asignar una sala por contar filas o mandar hilo privado a otro. |
| Fuera MVP, admin, rutas sin equivalencia | Retener sitio legacy acotado o decisión de retiro/revisión; dev routes 404. No eliminar datos o redirigir indiscriminadamente a páginas no equivalentes. |
| www/trailing slash/aliases | Mantener host canónico y una única cadena de redirect, probar 301 efectivo donde se proponga. La configuración permanent existente no es prueba HTTP ni garantía del código 301 del proveedor. |
| Preview/staging | Acceso restringido cuando aplique + X-Robots-Tag/meta noindex; no dos copias indexables del mismo producto. No confiar sólo en robots Disallow para retirar una URL ya indexada. |
| Sitemap/robots/OG | Sitemap sólo URLs públicas canónicas 200 indexables; metadata/OG sin datos privados. Corregir Allow/Disallow contradictorios con rutas actuales sin exponer negocio. Legales reales y 404 tienen metadatos apropiados. |
| HTTP | Verificar 200 landing, redirects directos, 404/410 de retirados según decisión, 401/403 APIs y no caché de negocio. El catch-all SPA actual puede devolver 200 a desconocidas: arreglar hosting antes del corte, no sólo dibujar NotFound. |
| PWA/SW | Inventariar registros/scopes/cachés actuales, workers push y versión; definir retiro/actualización acotados a Chactivo, purge de datos privados y prevención de app V1 cacheada. No borrar SW/cachés ajenos ni cachear originales/DTO privados. |

Orden futuro: fijar matriz con URLs/visitas útiles → ensayar preview noindex → revisar canonical/robots/sitemap/OG/HTTP/redirecciones y rollback → gate deploy/DNS → activar una versión canónica → observar cobertura/indexación/errores y conservar redirects útiles. No garantiza cero variación o penalización Google. Google recomienda mapping por URL y redirects permanentes de servidor cuando hay equivalencia; es un principio para el plan, no evidencia de haberlo aplicado: [movimientos de URLs](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes), [redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects). El contrato login-only prevalece aunque reduzca tráfico indexable.

## 12. Aceptación y límites de la verificación actual

Completado localmente: paquete independiente, DTOs y 70 puertos, matriz de 96 entradas false, entorno sin keys reales, ZIP visual por hash, inventario de rutas y plan de recepción/SIG. Typecheck estricto PASS y ocho pruebas runtime PASS: malformados/error≠éxito; respuesta A descartada al cambiar a B; aborto/transporte; certificación+entidad; puertos/streams indisponibles; config rechaza proyecto/roles privilegiados; histórico/comentarista independientes; PhotoPresentation rechaza campos original/path. Comprobaciones de tipos impiden authorId arbitrario, abrir chat por target, crear histórico desde puerto live o receipts sin IDs. No se construyó UI y no corresponde declarar build frontend PASS.

Validación final del artefacto: **1.069 archivos preexistentes inventariados conservan su hash; cero modificados o eliminados**. Las 70 operaciones tienen clasificación única; 96 entradas mantienen available=false y evidence=null. Cero imports externos o del grafo V1 en los módulos runtime nuevos. El escaneo de patrones de secretos en 154 payloads, incluidos los archivos interiores del Magic y las fuentes documentales del paquete, encontró cero candidatos. Esto verifica patrones conocidos, no demuestra ausencia matemática de cualquier secreto. ZIP Magic por hash exacto; el distribuible se comprueba por manifiesto y excluye node_modules/build/.env real. Registro detallado y hashes en temporal privado junto al paquete.

Pendiente de Lovable: frontend completo reproducible, visual/responsive/accesibilidad, estados honestos y fuente sin fixtures de producción. Pendiente de post-SIG: integración funcional, contracts estables, pruebas reales y cierre de gates backend AF2. Pendiente de lanzamiento: import/beta/deploy/DNS/SEO/SW/corte y contingencia autorizados. Ningún checkbox documental equivale a esos cierres.

Contadores de esta fase: SQL remoto=0, mutaciones de Supabase/Auth/Storage=0, RPC de negocio=0, creación de cuentas/sesiones=0, imports históricos=0, B01/B03 aplicados=0, deploy/commit/push/DNS=0, mensajes/envíos a Lovable=0. Hubo lectura local de fuentes y consulta pública de documentación Google/npm para documentación/toolchain, no acceso remoto al proyecto Supabase. No se cambiaron V1, configuración productiva ni contratos históricos.

## COPY-PASTE LOVABLE IMPLEMENTATION PROMPT

Construye el nuevo frontend **Chactivo V2** como constructor principal. Daniel revisará tu fuente completa; Codex la recibirá, integrará y certificará después de SIG explícito de Daniel. Esta instrucción autoriza construcción frontend en tu proyecto aislado, no integración canónica, deploy productivo, SQL/migraciones, importación real o cambio de dominio. No envíes datos ni solicites credenciales privilegiadas para superar errores.

### Material y autoridad

Adjunto `CHACTIVO_V2_LOVABLE_PACKAGE.zip`: contiene el Magic/Patterns aprobado `v2-integration/reference/magic-approved.zip`, contratos TypeScript, matriz, manifiesto de entorno y este maestro. El Magic tiene 133 archivos; SHA-256 **a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730**. Su nombre original fue be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip; el archivo idéntico encontrado se llamaba nueva interfaz de chactivo.zip. Usa sus fuentes como autoridad de estructura/jerarquía/tokens/Inter/claroscuro, no sus datos o permisos. React/TSX, Router 6 y Vite 5 son el punto de partida visual; usa toolchain coherente con lock propio, sin importar el package de V1 ni sobrescribir V1. No reconstruyas un reskin de la aplicación legacy.

Marca Chactivo y dominio chactivo.com. Backend exclusivo Supabase del proyecto **uvggszuvxdrdbaaedqyr**. AF1 fija producto; AF2 cerró catálogo físico para captura owner 20-10-2026 21:39:55 UTC. Catálogo cerrado NO significa backend V2 operativo. Los contratos aquí son **2.0.0-design.1**, no promesa de endpoints implementados. No necesitas acceso a los informes anteriores para entender las reglas siguientes.

### Tu trabajo frontend

Implementa la presentación completa, composición de componentes, rutas, formularios Auth/recovery, onboarding obligatorio con foto, estados de foto/reveal, Ahora, OPIN live/histórico y detalle/comentarios/replies, Chat salas/privados/solicitudes, Personas, Perfil, notificaciones, ajustes/privacidad y estados Result/loading/error/empty/denied/pendiente. Una instancia de router/Auth/theme por aplicación y un store/listener por scope/recurso. Conserva el diseño aprobado de Magic; añade los flujos obligatorios que falten.

Cinco destinos primarios: **Ahora / OPIN / Chat / Personas / Perfil**. Propuesta de rutas: `/` landing pública; `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`, `/auth/callback`; `/legal/:slug`; `/incorporacion`, `/incorporacion/foto`; `/ahora`; `/opin`, `/opin/new`, `/opin/:opinId`; `/chat/salas`, `/chat/salas/:threadId`, `/chat/privados`, `/chat/privados/:threadId`, `/chat/solicitudes`; `/personas`, `/u/:personId`, `/perfil`, `/notificaciones`, `/ajustes/:section`; NotFound. Validar secciones de chat y IDs; un path arbitrario no concede acceso. `/chat` resuelve a salas. Notificaciones y ajustes son secundarios. No incluir admin/galería dev en producto por venir en Magic.

Responsive: 360/390/768/1024/1440, mobile first, claro/oscuro, zoom 200%, safe areas, teclado móvil y composer visible, foco/labels/teclado y reduced motion. Hilo móvil sin listas/shell/nav superpuestos al teclado. Modales con focus trap/retorno/scroll apropiados. Mantén draft ante error. Ausencia de backend puede mostrarse como estado pendiente con explicación breve; no llenar la pantalla con jerga de implementación.

### Reglas de producto obligatorias

Login obligatorio. Sin guests o miembros Auth anónimos. Sesión registrada sin onboarding sólo puede usar bootstrap propio, legales/recovery/logout y foto propia según puertos. No negocio de terceros hasta elegibilidad servidor. No derives complete de session, metadata, checkbox o avatar_url.

Foto obligatoria sin omitir ni avatar vacío de cumplimiento. Backend procesa bytes y genera blur oficial; original privado. Nunca descargues original para blur CSS. PhotoPresentation usa handle opaco, no Storage path ni originalUrl. Reveal es request/grant/revoke por viewer y versión. Sólo intención explícita abre bytes originales por puerto autenticado fresco; granted no revela automáticamente el resto de la app. Nueva foto, block y revoke invalidan futuras entregas; fallo de candidata no desplaza una válida. Limpiar DOM/blob URLs/cachés al invalidar/logout; no prometer borrar capturas ya descargadas. Upload/procesando no significa ready/complete.

OPIN histórico es contenido real preservado e interactivo sin recuperar la cuenta original. Permite leer, comentar, responder, like, reacciones y favoritos cuando objeto/viewer/feature lo autoricen. **Reclaim no es requisito del MVP.** Histórico sin vínculo: etiqueta «Publicación histórica», nombre conservado permitido, placeholder neutro; sin perfil/request/chat/online ni intención actual. No lo presentes como usuario borrado/falso/anónimo/sancionado. No inventes Auth/perfil para darle interacción. Un comentario nuevo tiene su propio autor Supabase y capabilities independientes, aunque el post sea histórico; el comentario legacy sin link sigue sin perfil/contacto. Live siempre tiene autor canónico real, perfil/contacto sólo por capability. Múltiples myReactions están permitidas. Favorito OPIN es guardado privado, no follow de persona.

Seeds no son actividad genuina; huérfanos no tienen padre inventado; expirados elegibles son archivo sin reactivar presencia/intención. No siembres los conteos heredados ni crees v2_opin. Schema/ledger/importación pertenecen a ingeniería. No modifiques IDs/fechas/origen/snapshot por UI.

Chat privado exige aceptación legítima antes de relación/envío. Abrir usa conversationId existente consentido; contactar inicia solicitud. No llames al factory por target como shortcut. Estados V2: pending, accepted, rejected, cancelled, invalidated; razón blocked separada. Expired no habilitado sin regla real. No aceptar automáticamente solicitud inversa. Recibos sólo confirmados sobre mensajes realmente recibidos/visibles; nunca por timer.

Fuera MVP: verificación paga/selfie/documento, forum, eventos, rewards, gaming, featured ads, push externo, álbum social. No prometer typing, dispositivos, borrado de cuenta, favoritos/follow de personas o admin del prototipo sin contrato propio.

### Disponibilidad y backend real

**Ahora mismo NO hay capacidades remotas V2 CERTIFIED_AVAILABLE.** Construye presentación y adapters contra interfaces; la composición productiva inicial usa el adapter indisponible. `capabilities.json` clasifica cada operación. No intentes conectarte a endpoints para descubrir si existen; el nombre de un puerto NO es una RPC.

- AVAILABLE_AFTER_BOUNDED_FIX: Auth y stream Auth; profiles; OPIN live/comentario/like/reaction/save; requests; conversaciones/mensajes/receipts; salas/mensajes; notificaciones; preferencias; block/report; streams ya publicados. Hay sustrato reutilizable pero faltan repairs/coordinación/certificación, no basta un hotfix por grupo.
- NOT_IMPLEMENTED_YET: availability/rules, onboarding/elegibilidad, Personas, Ahora, OPIN histórico/replies, presencia por leases, foto/proceso/reveal/bytes y streams requests/reveal.
- NOT_NEEDED_V2: guests/Firebase runtime y funciones fuera del MVP indicadas arriba.
- Todas disponibles=false; ninguna evidencia de catálogo o mock convierte una fila a CERTIFIED_AVAILABLE.

Base física para orientar, **no autorización de wiring**: profiles/private_settings/preferences; opin_posts/comments/likes/reactions/saves; rooms/messages/reactions/receipts; private_requests/conversations/members/private_messages/private_message_receipts; notifications/blocks/reports; media_objects y user-media privado. No hay vista pública de producto certificada ni dominio físico foto/reveal/histórico implementado. Realtime ya publica messages, message_reactions, notifications, opin_posts, opin_comments, private_messages, private_message_receipts, room_presence; publicar no certifica acceso.

Gaps confirmados: B01 helper de membresía dos args INVOKER recursivo sigue pendiente; helper un arg ignora left_at y es otro alcance. Factory directo omite accepted y reactiva membresía; respond lo llama antes de accepted. Rechazo RPC escribe rejected contra CHECK legacy declined; request admite físicamente 300 pero wrapper/RPC recortan a 500. Send message omite author_id NOT NULL y su ON CONFLICT no concilia índice parcial; reply/media/payload necesitan validación. DML directo de private_messages y requests sigue siendo un bypass a cerrar. Notifications FK apunta a users legacy, INSERT público; profiles/presence/policies/grants incumplen privacidad/members-only. media_objects no acredita procesamiento; única policy Storage refiere card-media ausente y chat-private tampoco existe. No crees esos buckets o identidades falsas para hacer pasar un flujo.

Step2 está aplicado y aceptado. No repetir Step2/Window A/rollback. No ejecutar B01/B03 ni migraciones por este prompt. Ingeniería resolverá seguridad por packets propios y entregará transporte exacto, decoder, reglas, auth/scopes/errores y evidencia por vertical. Sólo después se conecta una capability CERTIFIED_AVAILABLE. Un flag/header V2 no crea aislamiento RLS frente a V1.

### Contrato técnico y comportamiento

Usa los DTO y puertos TypeScript que se reproducen debajo y vienen como archivos. No cambies sus significados ni los trates como rutas HTTP existentes. Puedes proponer extensiones tipadas de presentación registrándolas en entrega. No incluyas campos privados en DTO: email ajeno, birth_year, credenciales, legacy IDs/hash/ledger, in_private_with, Storage path, originalUrl o privilegios editables.

Result ok=true exige payload validado; false/undefined/{error}/error HTTP no son éxito. Error no es empty. Sólo una lectura exitosa vacía puede mostrar «sin resultados». Denied y pendiente conservan código seguro y UI honesta; no enumerar contenido privado. Draft/selección/modal/pending son locales; identidad, permisos, mensajes confirmados, online y photo ready nunca se persisten como autoridad local. Mantén clientMutationId/clientId en retry; mismo ID con payload distinto=CONFLICT. Paginación usa cursor opaco y límites publicados, no defaults de producto inventados.

Cruza disponibilidad certificada de operación + modo/subrecurso (histórico, media, stream) + capability por entidad + scope actual. Que un autor tenga ID no autoriza perfil/contacto. El servidor revalida cada operación. Al cambiar scope/sesión/foto/relación, cancelar pendientes y descartar respuestas antiguas, limpiar stores/listeners/handles. Subscribe tiene Result de apertura, eventos/estado/error y unsubscribe real. Un canal por scope/recurso aunque campana y página estén abiertas. Offline no activa fixtures ni marca receipts.

AuthSession no contiene tokens. Cualquier SDK/token pertenece al adapter certificado; no loguear passwords o persistir formularios. Env permitido cuando se habilite: VITE_SUPABASE_URL=`https://uvggszuvxdrdbaaedqyr.supabase.co`, VITE_SUPABASE_ANON_KEY pública aprobada (placeholder en paquete). No service_role, secret keys, PAT, DB passwords, Firebase keys, Admin SDK, segundo backend, relax RLS, SQL o tablas duplicadas. No producir .env con credenciales. Mientras Auth no esté certificado, formularios muestran indisponibilidad; no login fake en producción.

Puedes crear harness/fixtures exclusivamente dev, aislados y rotulados para review visual; no importados por producción ni usados como fallback. Eliminar Session/Social/Prototype providers de autoridad de datos, simulateRequest, autorrespuestas, fotos sintéticas como miembros, timers de éxito/read/online, uploads/compresión/PWA falsos y borrado de cuenta en memoria. Mantener sólo su valor visual. No inventar personas/posts/inbox/salas para una pantalla productiva.

### Retorno, revisión y SEO

Devuelve **fuente completa reproducible**: package y lock propios, config/entry, rutas/componentes/assets, adapters/ports, manifiesto de entorno sin claves, comandos build/typecheck/tests, capacidades pendientes y cambios propuestos de contrato. Incluye evidencia responsive/light-dark/accesibilidad, errores/limitaciones reales y origen/licencias de assets. Sin node_modules, secretos o build como sustituto de código. Pruebas con mocks no certifican autorización real o foto/reveal. Respeta la arquitectura y el visual; deja preparados los puertos pendientes.

Daniel y ChatGPT revisarán una entrega identificada por hash; **SIG explícito de Daniel** es obligatorio antes de importarla a Chactivo canónico. Entregar o compilar no es SIG. Codex integrará tras ese gate, conectará sólo backend certificado, cerrará gaps por packets propios y verificará build/tipos/contratos/A-B-C/recovery/privacidad/realtime/foto/histórico/consentimiento. Mantener V1 hasta corte, sin dual write permanente ni Firebase runtime V2. No publiques automáticamente el proyecto como producto final.

Preserva dominio/marca y estructura de rutas propuesta; landing/legales son públicas sin negocio privado. Business login-only/noindex/fuera sitemap aunque cueste SEO. Preview/staging noindex, sin duplicado indexable V1/V2. Canonical/robots/sitemap/OG y 404 preparados, sin OG de datos privados ni open redirects. Codex mantiene inventario de 113 rutas V1 en `seo/route-transition.json`, con 301 sólo ante equivalencia real; no ejecutar redirects/DNS desde tu frontend. No prometas cero impacto Google. No instalar SW que cachee originales, DTO privados o una V1 vieja. Deploy productivo, cutover DNS, borrado destructivo, Firebase shutdown, migración irreversible e import histórico masivo requieren gates específicos posteriores de Daniel.

### Definiciones exactas de diseño

Las siguientes definiciones forman el contrato cliente; el runtime inicial retorna BACKEND_NOT_READY para todas sus operaciones. No son DDL ni prueba de API disponible.

**models.ts**

```ts
/** Design contract 2.0.0-design.1, based on AF1 2.0.0-design. No remote availability is implied. */
export type ID = string;
export type UTC = string;
export type ErrorCode = 'AUTH_PENDING' | 'AUTH_REQUIRED' | 'ANONYMOUS_NOT_ALLOWED'
  | 'ONBOARDING_REQUIRED' | 'POLICY_REQUIRED' | 'FORBIDDEN' | 'NOT_FOUND'
  | 'INVALID_INPUT' | 'UNSUPPORTED' | 'BACKEND_NOT_READY' | 'CONSENT_REQUIRED'
  | 'BLOCKED' | 'CONFLICT' | 'RATE_LIMITED' | 'PHOTO_PROCESSING' | 'PHOTO_FAILED'
  | 'PHOTO_VERSION_CHANGED' | 'SESSION_CHANGED' | 'NOT_CONFIRMED' | 'SERVICE_ERROR';
export type Failure = { ok: false; code: ErrorCode; message: string; retryable: boolean };
export type Result<T> = { ok: true; data: T } | Failure;
export type Page<T> = { items: T[]; nextCursor: string | null };
export type PageInput = { cursor: string | null; limit: number };
export type Mutation = { clientMutationId: string };
export type Confirmed = { confirmed: true };
export type Resource<T> = {
  status: 'idle' | 'loading' | 'populated' | 'empty' | 'error';
  data: T | null; error: Failure | null; scopeRevision: string;
};
export type AvailabilityClass = 'CERTIFIED_AVAILABLE' | 'AVAILABLE_AFTER_BOUNDED_FIX'
  | 'NOT_IMPLEMENTED_YET' | 'NOT_NEEDED_V2';
export type CapabilityState = {
  classification: AvailabilityClass; available: boolean;
  reasonCode: string | null; evidence: string | null;
};
export type ProductAvailability = {
  contractVersion: '2.0.0-design.1'; capabilitiesRevision: string;
  scopeRevision: string; features: Record<string, CapabilityState>;
};
export type AuthSession = {
  status: 'loading' | 'signed_out' | 'anonymous_denied' | 'bootstrap' | 'eligible' | 'error';
  ownProfileId: ID | null; scopeRevision: string;
  onboarding: OnboardingState | null;
}; // Tokens belong to the Auth adapter, never to a view model.
export type OnboardingState = {
  stage: 'auth_confirmation' | 'age_policy' | 'photo' | 'processing' | 'complete' | 'blocked';
  requirements: Array<{ key: string; satisfied: boolean; requiredVersion: string | null }>;
  photoOperationId: ID | null; photoVersion: ID | null;
  canRetry: boolean; canComplete: boolean; error: Failure | null;
};
export type PhotoPresentation =
  | { kind: 'none'; alt: string; photoVersion: null }
  | { kind: 'blurred'; alt: string; photoVersion: ID; presentationHandle: string;
      canRequestReveal: boolean; revealState: 'none' | 'pending' | 'granted' | 'rejected';
      canOpenOriginal: boolean };
export type AuthorCapabilities = {
  canOpenAuthorProfile: boolean; canRequestPrivateChat: boolean; canStartPrivateChat: boolean;
};
export type AuthorVM = AuthorCapabilities & {
  authorDisplayName: string; authorAvatarPresentation: PhotoPresentation;
  authorProfileId: ID | null; attribution: 'historical_snapshot' | 'canonical';
};
export type ProfileVM = {
  id: ID; displayName: string; bio: string | null; city: string | null;
  photo: PhotoPresentation; presence: 'online' | 'offline' | 'hidden' | 'unknown';
  canOpenProfile: boolean; canRequestPrivateChat: boolean;
  canStartPrivateChat: boolean; canBlock: boolean; canReport: boolean;
};
export type PersonVM = ProfileVM;
export type OwnProfileVM = ProfileVM & { canEdit: boolean; onboarding: OnboardingState };
export type ProfilePatch = { displayName?: string; bio?: string | null; city?: string | null };
export type PreferencesVM = {
  theme: 'light' | 'dark' | 'system'; language: string;
  hiddenFromDiscovery: boolean; showOnlineStatus: boolean; allowPrivateRequests: boolean;
};
export type CountSummary = {
  currentCount: number; historicalCount: number | null; historicalCountVerified: boolean;
};
export type OpinPostVM = AuthorVM & {
  id: ID; content: string; createdAt: UTC; editedAt: UTC | null;
  isHistorical: boolean; displayState: 'live' | 'historical_archive';
  discussionState: 'open' | 'closed'; discussionActivityAt: UTC | null;
  canComment: boolean; canReact: boolean; canLike: boolean; canFavorite: boolean;
  canShare: boolean; canEdit: boolean; canRemove: boolean; canReport: boolean;
  isFavorited: boolean; myLike: boolean; myReactions: string[];
  likeSummary: CountSummary; reactionSummary: Array<CountSummary & { reaction: string }>;
  commentSummary: { visibleCount: number; hasMore: boolean };
};
export type OpinCommentVM = AuthorVM & {
  id: ID; postId: ID; content: string; createdAt: UTC; editedAt: UTC | null;
  isHistorical: boolean; replyToCommentId: ID | null;
  canReply: boolean; canRemove: boolean; canReport: boolean;
};
export type PrivateRequestVM = {
  id: ID; direction: 'incoming' | 'outgoing'; counterparty: PersonVM;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'invalidated';
  reasonCode: string | null; revision: string; createdAt: UTC; expiresAt: UTC | null;
  conversationId: ID | null; canAccept: boolean; canReject: boolean; canCancel: boolean;
};
export type MediaPresentation = { kind: 'image'; presentationHandle: string; alt: string };
export type MessageVM = {
  id: ID; clientId: string | null; conversationId: ID | null; roomId: ID | null;
  author: AuthorVM; content: string | null; media: MediaPresentation | null;
  createdAt: UTC; editedAt: UTC | null; isOwn: boolean; canRemove: boolean; canReport: boolean;
  reply: { messageId: ID; authorName: string; preview: string | null; unavailable: boolean } | null;
  receipt: 'sent' | 'delivered' | 'read' | 'unknown';
};
export type ConversationVM = {
  id: ID; counterparty: PersonVM; lastMessage: MessageVM | null;
  unreadCount: number; canSend: boolean; canReadArchive: boolean;
};
export type NotificationIntent = { kind: 'none' }
  | { kind: 'opin'; postId: ID; commentId: ID | null }
  | { kind: 'conversation'; conversationId: ID }
  | { kind: 'request'; requestId: ID }
  | { kind: 'reveal'; requestId: ID };
export type NotificationVM = {
  id: ID; title: string; body: string; createdAt: UTC; isRead: boolean;
  intent: NotificationIntent; canMarkRead: boolean; canRemove: boolean;
};
export type RoomVM = { id: ID; title: string; description: string | null; canRead: boolean; canSend: boolean };
export type RevealRequestVM = {
  id: ID; direction: 'incoming' | 'outgoing'; counterparty: PersonVM;
  photoVersion: ID; revision: string; state: 'pending' | 'granted' | 'rejected' | 'revoked' | 'invalidated';
  canGrant: boolean; canReject: boolean; canCancel: boolean; canRevoke: boolean;
};
export type PhotoOperation = {
  operationId: ID; photoVersion: ID;
  state: 'pending_upload' | 'processing' | 'ready' | 'failed' | 'retired';
  presentation: PhotoPresentation; error: Failure | null;
};
export type ProductRules = {
  revision: string; opinBody: { min: number; max: number }; commentBody: { min: number; max: number };
  requestMessageMax: number; pageLimitMax: number; reactions: string[];
  reportCategories: string[]; rates: Record<string, { limit: number; windowSeconds: number }>;
};
export type PhotoRules = {
  revision: string; recipeVersion: string; mimeTypes: string[]; maxBytes: number;
  minWidth: number; minHeight: number; maxPixels: number;
};
export type ReportReceipt = { id: ID; createdAt: UTC; status: 'received' | 'reviewing' | 'closed' };
export type AhoraSummary = {
  opin: Resource<Page<OpinPostVM>>; rooms: Resource<Page<RoomVM>>;
  people: Resource<Page<PersonVM>>; unreadNotifications: Resource<number>;
};
```

**ports.ts**

```ts
import type * as M from './models.js';

/** These names are CLIENT PORTS, never assumed RPC/HTTP endpoint names. */
type Op<I, O> = { input: I; output: O };
type Target = { profileId: M.ID };
type Post = { postId: M.ID };
type Conversation = { conversationId: M.ID };
type Room = { roomId: M.ID };
type RequestDecision = { requestId: M.ID; expectedRevision: string } & M.Mutation;
type MessageInput = M.Mutation & {
  clientId: string; content: string | null; mediaObjectId: M.ID | null;
  replyToMessageId: M.ID | null;
}; // No caller-supplied author, media path, MIME claim or reply snapshot.
export interface Operations {
  'app.getAvailability': Op<void, M.ProductAvailability>;
  'app.getRules': Op<void, M.ProductRules>;
  'auth.getState': Op<void, M.AuthSession>;
  'auth.signIn': Op<{ email: string; password: string }, M.AuthSession>;
  'auth.signUp': Op<{ email: string; password: string; displayName: string }, { confirmationRequired: boolean }>;
  'auth.signOut': Op<void, M.Confirmed>;
  'auth.requestRecovery': Op<{ email: string }, M.Confirmed>;
  'auth.completeRecovery': Op<{ password: string }, M.Confirmed>;
  'onboarding.getState': Op<void, M.OnboardingState>;
  'onboarding.acceptPolicyAge': Op<M.Mutation & { policyVersion: string; ageRuleVersion: string; ageAttestation: boolean }, M.OnboardingState>;
  'onboarding.complete': Op<M.Mutation & { expectedPhotoVersion: M.ID }, M.OnboardingState>;
  'profile.getOwn': Op<void, M.OwnProfileVM>;
  'profile.get': Op<Target, M.ProfileVM>;
  'profile.updateOwn': Op<M.Mutation & { patch: M.ProfilePatch }, M.OwnProfileVM>;
  'people.list': Op<M.PageInput & { city?: string }, M.Page<M.PersonVM>>;
  'ahora.getSummary': Op<void, M.AhoraSummary>;
  'opin.list': Op<M.PageInput & { mode: 'all' | 'live' | 'historical' }, M.Page<M.OpinPostVM>>;
  'opin.get': Op<Post, M.OpinPostVM>;
  'opin.create': Op<M.Mutation & { content: string }, M.OpinPostVM>;
  'opin.update': Op<M.Mutation & Post & { content: string }, M.OpinPostVM>;
  'opin.setState': Op<M.Mutation & Post & { discussionState: 'open' | 'closed' }, M.OpinPostVM>;
  'opin.remove': Op<M.Mutation & Post, M.Confirmed>;
  'opin.listComments': Op<M.PageInput & Post, M.Page<M.OpinCommentVM>>;
  'opin.addComment': Op<M.Mutation & Post & { content: string }, M.OpinCommentVM>;
  'opin.reply': Op<M.Mutation & Post & { parentCommentId: M.ID; content: string }, M.OpinCommentVM>;
  'opin.removeComment': Op<M.Mutation & { commentId: M.ID }, M.Confirmed>;
  'opin.setLike': Op<M.Mutation & Post & { desired: boolean }, M.OpinPostVM>;
  'opin.setReaction': Op<M.Mutation & Post & { reaction: string; desired: boolean }, M.OpinPostVM>;
  'opin.setFavorite': Op<M.Mutation & Post & { desired: boolean }, M.OpinPostVM>;
  'opin.listFavorites': Op<M.PageInput, M.Page<M.OpinPostVM>>;
  'opin.shareIntent': Op<Post, { postId: M.ID; internalRoute: string }>;
  'requests.list': Op<M.PageInput & { direction: 'incoming' | 'outgoing' }, M.Page<M.PrivateRequestVM>>;
  'requests.send': Op<M.Mutation & Target & { message: string }, M.PrivateRequestVM>;
  'requests.respond': Op<RequestDecision & { decision: 'accept' | 'reject' }, M.PrivateRequestVM>;
  'requests.cancel': Op<RequestDecision, M.PrivateRequestVM>;
  'privateChat.list': Op<M.PageInput, M.Page<M.ConversationVM>>;
  'privateChat.open': Op<Conversation, M.ConversationVM>;
  'privateChat.getMessages': Op<M.PageInput & Conversation, M.Page<M.MessageVM>>;
  'privateChat.send': Op<MessageInput & Conversation, M.MessageVM>;
  'privateChat.markDelivered': Op<M.Mutation & Conversation & { messageIds: M.ID[] }, M.Confirmed>;
  'privateChat.markRead': Op<M.Mutation & Conversation & { messageIds: M.ID[] }, M.Confirmed>;
  'rooms.list': Op<M.PageInput, M.Page<M.RoomVM>>;
  'rooms.listMessages': Op<M.PageInput & Room, M.Page<M.MessageVM>>;
  'rooms.send': Op<MessageInput & Room, M.MessageVM>;
  'presence.join': Op<M.Mutation & Room, { leaseId: M.ID; expiresAt: M.UTC }>;
  'presence.heartbeat': Op<M.Mutation & { leaseId: M.ID }, { expiresAt: M.UTC }>;
  'presence.leave': Op<M.Mutation & { leaseId: M.ID }, M.Confirmed>;
  'notifications.list': Op<M.PageInput, M.Page<M.NotificationVM>>;
  'notifications.markRead': Op<M.Mutation & { ids: M.ID[] }, M.NotificationVM[]>;
  'preferences.get': Op<void, M.PreferencesVM>;
  'preferences.updatePrivacy': Op<M.Mutation & { patch: Pick<M.PreferencesVM, 'hiddenFromDiscovery' | 'showOnlineStatus' | 'allowPrivateRequests'> }, M.PreferencesVM>;
  'preferences.updateTheme': Op<M.Mutation & { theme: M.PreferencesVM['theme'] }, M.PreferencesVM>;
  'safety.block': Op<M.Mutation & Target, M.Confirmed>;
  'safety.unblock': Op<M.Mutation & Target, M.Confirmed>;
  'safety.listBlocked': Op<M.PageInput, M.Page<M.PersonVM>>;
  'safety.report': Op<M.Mutation & { targetType: 'profile' | 'opin' | 'comment' | 'message'; targetId: M.ID; category: string; details: string }, M.ReportReceipt>;
  'safety.listOwnReports': Op<M.PageInput, M.Page<M.ReportReceipt>>;
  'photo.getRules': Op<void, M.PhotoRules>;
  'photo.beginUpload': Op<M.Mutation & { byteSize: number; mimeType: string }, M.PhotoOperation>;
  'photo.upload': Op<M.Mutation & { operationId: M.ID; bytes: Blob }, M.PhotoOperation>;
  'photo.getOperation': Op<{ operationId: M.ID }, M.PhotoOperation>;
  'photo.activate': Op<M.Mutation & { operationId: M.ID; expectedPhotoVersion: M.ID | null }, M.PhotoOperation>;
  'photo.cancel': Op<M.Mutation & { operationId: M.ID }, M.PhotoOperation>;
  'photo.readBlurred': Op<{ presentationHandle: string; photoVersion: M.ID }, Blob>;
  'photo.requestReveal': Op<M.Mutation & Target & { photoVersion: M.ID }, M.RevealRequestVM>;
  'photo.listRevealRequests': Op<M.PageInput & { direction: 'incoming' | 'outgoing' }, M.Page<M.RevealRequestVM>>;
  'photo.respondReveal': Op<RequestDecision & { decision: 'grant' | 'reject' }, M.RevealRequestVM>;
  'photo.cancelReveal': Op<RequestDecision, M.RevealRequestVM>;
  'photo.revokeReveal': Op<RequestDecision, M.RevealRequestVM>;
  'photo.readOriginal': Op<{ presentationHandle: string; photoVersion: M.ID; range: string | null }, Blob>;
}
export type Operation = keyof Operations;
export type Input<K extends Operation> = Operations[K]['input'];
export type Output<K extends Operation> = Operations[K]['output'];
export type RequestContext = { scopeRevision: string; signal?: AbortSignal };
export type StreamEvent =
  | { kind: 'auth'; scopeRevision: string; session: M.AuthSession }
  | { kind: 'invalidate'; scopeRevision: string; resourceId: M.ID | null; revision: string };
export type Stream =
  | { kind: 'auth' }
  | { kind: 'conversation'; conversationId: M.ID }
  | { kind: 'room' | 'presence'; roomId: M.ID }
  | { kind: 'notifications' | 'opin' | 'requests' | 'reveal' };
export type StreamCallbacks = {
  onEvent(event: StreamEvent): void;
  onStatus(status: 'connecting' | 'connected' | 'reconnecting' | 'closed'): void;
  onError(error: M.Failure): void;
};
export type Subscription = { unsubscribe(): void };
export interface Ports {
  invoke<K extends Operation>(operation: K, input: Input<K>, context: RequestContext): Promise<M.Result<Output<K>>>;
  subscribe(stream: Stream, callbacks: StreamCallbacks, context: RequestContext): M.Result<Subscription>;
}
```

### Criterios de entrega frontend

Antes de devolver la carpeta: build y typecheck de tu frontend ejecutados con resultados reales; cinco destinos y deep links; histórico sin perfil/contacto y comentarista actual independiente; foto/reveal/onboarding sin ready falso; chat sólo por capabilities y conversationId consentido; disabled/pendiente para todo backend no certificado; ningún fixture, Firebase o secreto en grafo productivo; Result/error/empty/scopes correctos; responsive y foco documentados. Entregar evidencia y lista de limitaciones sin afirmar backend o producción listos.

Construye la experiencia frontend completa con estos límites. La siguiente acción de Daniel será revisar tu fuente y decidir SIG; no le atribuyas una aprobación anticipada ni despliegues/cambies infraestructura.
