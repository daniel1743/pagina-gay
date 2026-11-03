# CHACTIVO — V1 FORGOTTEN FEATURES AUDIT (R1)
## Arqueología funcional del legado

**Estado:** `DESIGN/RESEARCH ONLY`. **No implementa, no modifica, no migra, no despliega.**
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`.
**Alcance:** Chactivo V1 (SPA React en `src/`) y su documentación histórica.
**Prohibiciones respetadas:** sin cambios en V1, sin cambios en V2, sin migración de código, sin backend, sin SQL, sin Production, sin deploy, sin commit/push. Sólo lectura, `grep` y `git log`.

> **Regla de lectura de este documento.** V1 es **evidencia histórica**, no fuente canónica. Nada de lo aquí descrito debe copiarse como arquitectura. El objetivo es recuperar **ideas de producto**, y cada idea que se recupere tendrá que rehacerse con las reglas de V2 (consentimiento, sin simulación, sin datos personales innecesarios).

---

# 0 · Método y niveles de evidencia

## 0.1 · Cómo se ha reconstruido

1. **Mapa de rutas real** leído de `src/App.jsx` (758 líneas, 113 entradas declaradas).
2. **Censo de componentes y servicios**: qué existe, quién lo importa, qué escribe en backend.
3. **Prueba de alcanzabilidad**: para cada superficie, la cadena `ruta → componente → servicio → tabla`.
4. **Prueba de vida**: `grep` de importadores en todo `src/`. Un componente sin importadores es código muerto **aunque parezca terminado**.
5. **Trazabilidad git** para fechas de apagado.
6. **Documentación histórica** leída como hipótesis, nunca como prueba.

## 0.2 · Niveles de evidencia (se citan en cada ficha)

| Nivel | Significado |
|---|---|
| **A · CÓDIGO CONFIRMADO** | Leído directamente el archivo y sus llamadas. La afirmación se sostiene sin interpretación. |
| **B · RUTA CONFIRMADA** | La ruta existe en `src/App.jsx`, pero redirige o no monta la superficie. |
| **C · HUÉRFANO CONFIRMADO** | El componente/servicio existe y **no lo importa nadie** (grep exhaustivo de `src/`). |
| **D · DOCUMENTO / HIPÓTESIS** | Sólo aparece en documentación o en copias `.backup`. Se marca como hipótesis. |
| **E · MEMORIA DEL OWNER** | Sólo el owner puede confirmarlo. |

## 0.3 · Lo que este documento NO afirma

- No afirma que una funcionalidad se usara alguna vez en producción: prueba **existencia**, no **uso**.
- No atribuye intención de producto donde el código no la escribe.
- No convierte un nombre de archivo en una funcionalidad (p. ej. `ForumThreadDetailPage.jsx` existe, mide **0 bytes** y no se usa).

---

# 1 · El caso que el owner recordaba: el Foro Anónimo

> Pregunta del owner: *un foro anónimo donde la gente podía compartir problemas, experiencias o situaciones personales.*

**Existe. Está completo por dentro y desconectado por fuera.** Se llamaba **«Foro Anónimo»** en su propia página y **«Foro de Apoyo»** en el lobby.

## 1.1 · Las sub-preguntas del owner, respondidas con evidencia

| Pregunta | Respuesta | Evidencia |
|---|---|---|
| **Nombre** | «Foro Anónimo» / «Foro de Apoyo» / SEO: «Foro Gay Chile Anónimo» | `src/pages/AnonymousForumPage.jsx:20,239`; `src/pages/LobbyPage.jsx.backup:252-256` |
| **Ruta** | `/anonymous-forum` y `/foro-gay` (con barra final). Hoy **redirigen** a `/chat/principal` | `src/App.jsx:629-632` + comentario `{/* ⏸️ TEMPORAL: foro oculto */}` |
| **Estructura** | Listado con filtro por categoría y orden (recientes / popular) + modal «Crear Nuevo Hilo» + detalle con respuestas | `AnonymousForumPage.jsx:12,151-159,300-313,359`; `ThreadDetailPage.jsx:127-243` |
| **Anonimato real o aparente** | **Aparente de cara al usuario; trazable en la base de datos.** La tabla guarda `author_id → profiles(id)` y muestra `anonymous_id` + «Usuario Anónimo #N». Quien lee no ve quién escribió; el sistema sí lo sabe | `supabase/migrations/202608270022_forum.sql:3-13`; `src/services/forumService.js:36-73` |
| **Comentarios / respuestas** | Sí, con respuesta anidada por mención (`@nombre`) y votos por respuesta. **El backend existe; la UI de detalle no lo usa** (ver §1.3) | `ThreadDetailPage.jsx:85-95,199-241`; `forumService.js:194-234` |
| **Moderación** | Administración completa (listar, crear, editar, borrar hilos y respuestas) en el panel de admin, con RLS de admin para `update`/`delete`. **No hay botón de denuncia dentro del foro** | `src/pages/AdminPage.jsx:72-77,229-230,2177-2535`; SQL `:44-57` |
| **Categorías** | 5 fijas: *Apoyo Emocional, Recursos, Experiencias, Preguntas, Logros* (+ «Todos») | `AnonymousForumPage.jsx:12` |
| **Persistencia** | Supabase: `forum_threads`, `forum_replies`, `forum_votes`; trigger de contador de respuestas; RPC `toggle_forum_vote`; RPC `increment_forum_view`; realtime publicado. Firebase como vía heredada | SQL `:3-99`; `forumService.js:11-12,14-15` |
| **Público o autenticado** | **Lectura pública** (política `select` a `anon` y `authenticated`). **Escritura sólo con cuenta registrada** (política `insert` con `author_id = auth.uid()`); invitados y anónimos rechazados con «Registro Requerido» | SQL `:28-42`; `AnonymousForumPage.jsx:194-208`; `CreateThreadModal.jsx:22-56` |
| **¿Estaba vivo?** | Sí, con fecha de lanzamiento declarada en su propio schema SEO (`datePublished: 2026-02-21`) y apagado el **2026-03-06** como «TEMPORAL» | `AnonymousForumPage.jsx:54`; `public/sitemap.xml:82`; `public/robots.txt:52-53`; commit `075cadba` (2026-03-06) |

## 1.2 · Estructura real del dato

- **Hilo**: `title` (1–180), `content` (1–10000), `category`, `anonymous_id`, `author_display`, `reply_count`, `like_count`, `view_count`.
- **Respuesta**: `thread_id`, `content`, `author_id`, `anonymous_id`, `like_count`.
- **Voto**: clave primaria `(user_id, entity_type, entity_id)` — un voto por persona y entidad.
- **Vista**: contador por RPC, no por escritura de cliente.

Todo ello en `supabase/migrations/202608270022_forum.sql`.

## 1.3 · El detalle que importa: la mitad de la UI es un simulacro

`ThreadDetailPage.jsx` es la página que **sí sigue montada** (`src/App.jsx:633`). Importa `voteThread`, `voteReply` y `getReplies`… y **no llama a ninguno de los tres para escribir**:

| Intención | Qué hace el código | Evidencia |
|---|---|---|
| Publicar respuesta | Crea un objeto **local** con id `reply_${Date.now()}` y hace `setReplies([...replies, newReply])`. No hay escritura. Al recargar, desaparece | `ThreadDetailPage.jsx:62-77` |
| Votar hilo | `const handleVote = () => { setLikedThread(true); }` — sin llamada de servicio | `ThreadDetailPage.jsx:105` |
| Votar respuesta | `setLikedReplies(...)` — sin llamada de servicio | `ThreadDetailPage.jsx:106` |
| Fecha | `formatTime = () => 'Hace un momento'` — constante | `ThreadDetailPage.jsx:108` |

Grep de `voteThread(`, `voteReply(`, `addReply(` en ambas páginas del foro: **cero llamadas**. El servicio completo (`forumService.js`, 23 KB, 20 exportaciones, con caminos Supabase y Firebase) está **construido y sin usar por la interfaz**.

## 1.4 · Por qué desapareció de la vista

No fue un borrado: fue un **redirect temporal**.

- `src/App.jsx:629-632`: `/anonymous-forum` y `/foro-gay` → `Navigate to="/chat/principal"`.
- `src/pages/AnonymousForumPage.jsx` **no lo importa nadie** (0 referencias en `src/`), así que la página ni siquiera entra en el bundle.
- `public/sitemap.xml:82`: «⏸️ TEMPORAL (2026-03-06): /anonymous-forum y /foro-gay ocultos y redirigidos a /chat/principal».
- `public/robots.txt:52-53`: `Disallow: /foro-gay`, `Disallow: /anonymous-forum`, dentro del bloque «⏸️ BLOQUEO TEMPORAL (2026-03-06): features pausadas».
- El lobby antiguo tenía una tarjeta horizontal **«Foro de Apoyo — Comparte experiencias, pide consejos y encuentra recursos en nuestro foro anónimo. Comunidad de apoyo mutuo 24/7. [Activo]»** que navegaba a `/anonymous-forum` (`LobbyPage.jsx.backup:252-265`). En el lobby actual esa tarjeta horizontal la ocupa **OPIN** (`LobbyPage.jsx:126-142`).
- El `Centro de Salud Mental` del lobby todavía dice «**El foro está pausado**» (`SaludMentalModal.jsx:47-50`).

**Seis meses después, el «temporal» sigue en pie** y el apagado ya no es un estado: es la situación.

## 1.5 · Lectura de producto

Lo que existía era exactamente lo que el owner recuerda, y además con una decisión de diseño notable: **anónimo para leer y para mostrarse, con cuenta obligatoria para escribir**. Eso evita el foro anónimo sin responsabilidad y, a la vez, conserva la utilidad de «no quiero que se sepa que fui yo».

Lo que fallaba era la confianza: **anonimato sólo en pantalla**, cero moderación dentro del foro, y la mitad de la interacción (responder, votar) simulada. Recuperar el foro sin resolver esas tres cosas sería recuperar el problema.

---

# 2 · Fichas

Formato: nombre · estado V1 · V2 · valor · recomendación · evidencia. Los niveles de evidencia son los de §0.2.

---

## F-01 · Foro Anónimo («Foro de Apoyo»)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Foro Anónimo» / «Foro de Apoyo» |
| **Descripción** | Espacio público de lectura para compartir experiencias, dudas y apoyo; publicación con cuenta pero firma anónima |
| **Ruta / componente** | `/anonymous-forum`, `/foro-gay` (redirigen); `AnonymousForumPage`, `ThreadDetailPage`, `components/forum/*` |
| **Quién podía usarlo** | Leer: cualquiera. Publicar: cuenta registrada (no invitado, no anónimo) |
| **Privacidad** | Público; identidad oculta en pantalla, enlazada en base de datos |
| **Estado V1** | **DEAD_CODE** (superficie oculta; backend real) |
| **Equivalente V2** | **MISSING** — no hay ruta de foro en `v2-integration/approved/src/routes` |
| **Valor potencial** | **HIGH** |
| **Recomendación** | **RECOVER** (rehacer la idea bajo reglas V2; ver §5) |

**Evidencia:** A + B + C. Ver §1 completo. Además: `ForumThreadDetailPage.jsx` es un archivo de **0 bytes** y sin importadores.

---

## F-02 · Centro de Salud Mental (hub de apoyo)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Centro de Salud Mental» |
| **Descripción** | Modal con cuatro accesos: *Sala de Apoyo Anónima*, *Chat con IA de Apoyo*, *Foro Anónimo*, *Habla con un Psicólogo*. Declara límites: «Chactivo no es un servicio de emergencia ni reemplaza apoyo profesional» |
| **Ruta / componente** | `src/components/lobby/SaludMentalModal.jsx`, montado en `LobbyPage.jsx:1293` |
| **Quién podía usarlo** | Usuarios registrados (el lobby bloquea modales a invitados) |
| **Privacidad** | Derivaba a superficies con distintos niveles (público / IA / profesional) |
| **Estado V1** | **DEAD_CODE** — el modal se renderiza si `activeModal === 'SaludMentalModal'`, pero **ninguna tarjeta del lobby lo activa** (el `cardData` actual sólo tiene `RoomsModal` y `DenunciaModal`) |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **HIGH** (como idea; no como pantalla) |
| **Recomendación** | **REIMAGINE** |

**Evidencia:** A + C. `SaludMentalModal.jsx:90-96` (título y descargo), `:62-83` (cuatro opciones), `:14-61` (cuatro handlers; tres terminan en `toast` «no disponible»). `LobbyPage.jsx:86-119` (cardData sin esta tarjeta), `:1293` (render inalcanzable).

**Hallazgo:** es el artefacto más claro del producto que el owner recuerda. Las cuatro puertas existen y las cuatro están cerradas, cada una con su propio mensaje. Eso convierte este modal en el **inventario de la deuda**: apoyo anónimo (F-03), IA de apoyo (F-05), foro (F-01), profesional (F-04).

---

## F-03 · Sala de Apoyo Anónima (`/anonymous-chat`)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Sala de Apoyo Anónima»; página «Recursos y conversación LGBT+» |
| **Descripción** | Página **informativa** de SEO que explica normas y límites y deriva al chat principal. No es un chat: no lee ni escribe mensajes |
| **Ruta / componente** | `/anonymous-chat` (**activa y pública**, `src/App.jsx:627`); `src/pages/AnonymousChatPage.jsx` |
| **Quién podía usarlo** | Cualquiera (allow explícito en `robots.txt`: `Allow: /anonymous-chat`) |
| **Privacidad** | Pública, sin conversación real |
| **Estado V1** | **PARTIAL** — superficie viva, producto inexistente |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **REIMAGINE** |

**Evidencia:** A + B. `AnonymousChatPage.jsx:126-130` («No prometemos anonimato total ni disponibilidad constante»), `:194` («Esta página no inicia una conversación de apoyo independiente»). Sin importaciones de servicios de chat (`:1-9`). `public/robots.txt:38`.

**Riesgo detectado:** el `SaludMentalModal` ofrece «Sala de Apoyo Anónima» y lo que hay detrás es una landing que dice que no hay sala. Una promesa que se desmiente a sí misma en un clic.

---

## F-04 · «Habla con un Psicólogo»

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Habla con un Psicólogo» |
| **Descripción** | Acceso a sesiones profesionales desde la app |
| **Ruta / componente** | Opción del `SaludMentalModal` (`:73-80`) |
| **Quién podía usarlo** | Registrados |
| **Privacidad** | Sería dato de salud — categoría sensible |
| **Estado V1** | **DEAD_CODE** (toast: «Chactivo no ofrece sesiones psicológicas desde esta sección») |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **NEEDS_OWNER_RECALL** |

**Evidencia:** A. `SaludMentalModal.jsx:73-80`.

**Nota:** no hay código de agenda, pago ni derivación. Es una idea declarada, no una función empezada. Cualquier recuperación exige decisión legal y de responsabilidad, no técnica.

---

## F-05 · «Chat con IA de Apoyo»

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Chat con IA de Apoyo» (marcado *Premium*) |
| **Descripción** | Acompañamiento conversacional con IA para situaciones personales |
| **Ruta / componente** | Opción del `SaludMentalModal` (`:58-67`) |
| **Estado V1** | **DEAD_CODE** (toast «La herramienta de IA está desactivada») |
| **Equivalente V2** | **PARTIAL** — existe el asistente de producto (KB cerrada, endpoint apagado), pero **no es de apoyo emocional** y su KB prohíbe ese territorio |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **NEEDS_OWNER_RECALL** |

**Evidencia:** A. `SaludMentalModal.jsx:23-42,58-67`; el asistente V2 está en `v2-integration/approved/src/server/assistant/`.

**Advertencia de producto:** un asistente de apoyo emocional es un producto distinto del asistente informativo que V2 tiene construido (KB de 18 entradas sobre la app, con afirmaciones prohibidas y abstención). Reutilizar el endpoint para esto sería un cambio de responsabilidad, no una reutilización.

---

## F-06 · Baúl de Perfiles (tarjetas, likes, matches, actividad, métricas)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Baúl» / «Baúl de Perfiles» |
| **Descripción** | Tarjeta persistente por usuario (rol, etnia, bio, intención, horarios, fotos) con descubrimiento; like mutuo ⇒ **match**; huella, visita, impresión; feed de actividad recibida; métricas de popularidad; mensaje directo desde la tarjeta |
| **Ruta / componente** | `/baul` (`App.jsx:636`); `BaulPage`, `components/baul/*` (10 archivos) |
| **Quién podía usarlo** | Cuenta; `BaulPage` bloquea a invitados |
| **Privacidad** | Perfil propio con tarjeta; intenciones con caducidad; likes y visitas visibles al dueño |
| **Estado V1** | **DEAD_CODE por feature flag**, no por abandono |
| **Equivalente V2** | **PARTIAL** — `/personas` (descubrimiento con consentimiento), `/u/$personId`, `/perfil`, álbum; no hay tarjeta, like, match ni actividad |
| **Valor potencial** | **HIGH** |
| **Recomendación** | **REIMAGINE** (decisión de producto, no de migración) |

**Evidencia:** A + D.
- `src/config/featureFlags.js:1` — `export const ENABLE_BAUL = false;`
- `BaulPage.jsx:38-61` — con la bandera apagada devuelve «Servicio pausado / Las tarjetas, likes y matches están temporalmente desactivados mientras se completa su backend seguro».
- Persistencia real detrás: `tarjetaService.js:277,345` (`tarjetas`), `:795` (`matches`), `:1130` (`tarjetas/{id}/actividad`), `:764` (like vía Cloud Function).
- Documento de origen: `documentacion_md/05-chat-opin-baul/BAUL-TARJETAS-IMPLEMENTADO.md:3-4` («29 de enero de 2026 — LISTO PARA INTEGRAR») → **D, hipótesis de intención**.
- Entradas de navegación ocultas por la misma bandera: `Header.jsx:157`, `ChatBottomNav.jsx:481,549`, `LobbyPage.jsx:1238`, `ChatPage.jsx:3932`.

**Por qué importa:** es la única funcionalidad del legado que concentra las tres cosas que V2 persigue por separado (descubrimiento, consentimiento, conversación), y su apagado no fue técnico: fue una decisión de seguridad explícita («mientras se completa su backend seguro»).

---

## F-07 · Esencias

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Esencias» — «Deja tu mensaje para que otros sepan que estuviste aquí. Dura 1 semana.» |
| **Descripción** | Mensaje corto de presencia (3–300 caracteres) con caducidad de 7 días, mostrado en una columna de «usuarios recientemente aquí» |
| **Ruta / componente** | `components/esencias/*`; **sin ruta** |
| **Estado V1** | **DEAD_CODE** — `EsenciasColumn` no lo importa nadie |
| **Equivalente V2** | **REPLACED** — `/_app/esencias`: «Pensamientos cortos y temas abiertos de la comunidad. Sólo texto.» |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **MERGE_WITH_V2_FEATURE** |

**Evidencia:** A + C. `CreateEsenciaModal.jsx:39-42`; `EsenciasColumn.jsx:171-175`; `esenciasService.js:17,122-167`; V2: `v2-integration/approved/src/routes/_app/esencias/index.tsx:17-20`.

**Matiz que no debe perderse:** la esencia V1 **caducaba** y significaba «estoy aquí ahora». La de V2 es un feed de texto. Son dos productos distintos con el mismo nombre. Si el owner recuerda «Esencias» como señal de presencia, V2 ha conservado el nombre y perdido la función.

---

## F-08 · Estados de sala 24 h con reacciones

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Estados» |
| **Descripción** | Estado efímero por persona y sala (texto corto + insignia de rol), visible a quien está en línea, con reacciones (🔥 Arde, ✨ Brilla, 👀 Mirada, 💜 Me gusta, 👑 Premium) y borrado automático a las 24 h; cooldown por usuario |
| **Ruta / componente** | `components/chat/ChatStatesStrip.jsx` (706 líneas) + `services/chatStatesService.js` |
| **Quién podía usarlo** | Usuarios en la sala; invitados en sólo lectura («Solo lectura», `:122`) |
| **Privacidad** | Dentro de la sala, efímero por diseño |
| **Estado V1** | **DEAD_CODE** — `ChatStatesStrip` no lo importa nadie (0 referencias externas) |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **HIGH** |
| **Recomendación** | **RECOVER** |

**Evidencia:** A + C. `ChatStatesStrip.jsx:25-29,122,488-552`; `chatStatesService.js:93` (`room_states` con `expires_at`), `:172` (upsert por `room_id,author_id`), `:254-320` (`room_state_reactions`), `:166` (límite por usuario en ventana).

**Por qué es el mejor candidato técnico del lote:** está completo (UI + servicio + tablas + cooldown + reacciones), es pequeño, es efímero por diseño —lo que lo alinea con la doctrina de estado de V2— y **no existe nada parecido en V2**. Recuperarlo es conectar, no inventar.

---

## F-09 · Favoritos

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Favoritos» (máx. 15) |
| **Descripción** | Lista personal de hasta 15 personas, con acceso desde el perfil y desde el modal de usuario |
| **Ruta / componente** | `components/chat/FavoritesModal.jsx`; montado en `ProfilePage.jsx:461` y `UserProfileModal.jsx:320` |
| **Estado V1** | **ACTIVE** — `users.favorites` (array en Firestore), funciones `addFavorite`/`removeFavorite`/`getFavorites` |
| **Equivalente V2** | **PARTIAL** — el propio código de V2 declara los filtros de favoritos como pendientes: «Magic filters without a contract field (mutual interest, favorites, following) render as pending» (`routes/_app/personas.tsx:20`) |
| **Valor potencial** | **LOW** |
| **Recomendación** | **MERGE_WITH_V2_FEATURE** |

**Evidencia:** A. `socialService.js:2292-2330,2607-2613`.

---

## F-10 · Comentarios de perfil

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Comentarios» (perfil) |
| **Descripción** | Muro de comentarios con likes/dislikes en el perfil propio |
| **Ruta / componente** | `components/profile/ProfileComments.jsx`, montado en `ProfilePage.jsx:409` |
| **Estado V1** | **PARTIAL / contenido simulado** — dos comentarios **hardcodeados** («Carlos», «Matias») como estado inicial; publicar añade al estado local; el botón secundario abre «ComingSoon» |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** |

**Evidencia:** A. `ProfileComments.jsx:11-14` (mock), `:20-45` (estado local), `:8` (`ComingSoonModal`).

**Motivo del descarte:** es exactamente el patrón que V2 prohíbe — actividad inventada visible al usuario. Recuperarlo exigiría empezarlo de cero, y el perfil de V2 ya tiene superficies de interacción con consentimiento.

---

## F-11 · Eventos con sala automática

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Eventos» |
| **Descripción** | Evento con fecha, duración y **sala de chat propia** (`evento_<ts>_<uuid>`); apuntarse (RSVP), contador de asistentes, recordatorio local, insignia por participación |
| **Ruta / componente** | `services/eventosService.js` (530 líneas), `components/admin/AdminEventosPanel.jsx`, `components/eventos/*`; **sin ruta `/eventos`** |
| **Quién podía usarlo** | Crear: panel de admin. Ver/apuntarse: nadie (UI huérfana) |
| **Estado V1** | **PARTIAL** — admin activo y persistencia real; **toda la superficie de usuario está muerta** |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **REIMAGINE** |

**Evidencia:** A + C + B.
- Persistencia: `supabase/migrations/202608270014_events.sql` (`events`, `event_attendees`, realtime); servicio `:40-52` (crear con sala), `:210-223` (RSVP).
- Admin: `AdminPage.jsx:83,3146`.
- Superficie de usuario: `EventoBanner.jsx` y `EventReminderPopup.jsx` **no los importa nadie** (0 referencias). `public/robots.txt` mantiene `Disallow: /eventos` bajo «features pausadas», y la ruta **no existe** en `App.jsx`.
- El lobby antiguo tenía tarjeta `EventosModal`; hoy cae en el bloque «Próximamente» (`LobbyPage.jsx:148-160`).

**Detalle de seguridad:** la política de `insert` en `events` permite a **cualquier** usuario autenticado crear eventos (`202608270014_events.sql:38-41`); «sólo admin» es una restricción de interfaz, no de base de datos.

---

## F-12 · Rondas temáticas programadas

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Eventos programados» / rondas — «⚡ Ronda Express», «📍 Ronda de Zonas», «🔥 Ronda Hot», «💬 Ronda de Chat» |
| **Descripción** | Calendario recurrente por sala: una ronda temática **cada 3 horas** en `principal`, más noches semanales temáticas por vertical (gaming). Justificado en el propio archivo como «solución ética al cold start» |
| **Ruta / componente** | `src/config/scheduledEvents.js` (422 líneas) + `components/events/EventsCalendar.jsx` |
| **Estado V1** | **DEAD_CODE** — la cadena `ChatPage → ChatLandingPage → EventsCalendar` está cortada: el import está comentado y el uso también (`ChatPage.jsx:27-28,7844`); `ChatSecondaryPage`, su único otro consumidor, no lo importa nadie |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **MEDIUM** (coste de recuperación: muy bajo) |
| **Recomendación** | **RECOVER** |

**Evidencia:** A + C + D. `scheduledEvents.js:14-20,38-70`; `:86-116` (noches semanales antiguas comentadas, incl. «💭 Miércoles de Confesiones»); `EventsCalendar.jsx:6`.

**Valor real:** no requiere backend. Es una tabla de temas y un reloj. Su apagado dejó el chat sin ninguna razón de marca para volver a una hora concreta.

---

## F-13 · Videos destacados / contenido comunitario

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Videos Destacados» |
| **Descripción** | Tres tarjetas de contenido comunitario hardcodeado: *Marcha del Orgullo Santiago 2024*, *Testimonios: Vivir siendo LGBT+ en Chile*, *Guía práctica: Citas seguras y consentimiento*. Al pulsar: «Pronto podrás ver…» |
| **Ruta / componente** | `LobbyPage.jsx.backup:126-145` (componente `VideoSection`) |
| **Estado V1** | **DEAD_CODE / contenido inventado** — eliminado del lobby actual; nunca tuvo reproductor |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** |

**Evidencia:** D + A (copia `.backup`). No hay `videoService`, ni tabla, ni URLs de vídeo reales.

---

## F-14 · Salas por intención (amistad, «quedar ya», conversas libres, global, gaming)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Sala amistad», «Quedar Ya», «Conversas Libres», «Chat Global», «Gaming» |
| **Descripción** | Salas separadas por intención declarada (amistad / encuentro inmediato / conversación / juego). «Quedar Ya» es la única del legado orientada explícitamente a **encuentros** |
| **Ruta / componente** | `/chat/amistad`, `/chat/quedar-ya`, `/chat/conversas-libres`, `/chat/global`, `/chat/gaming` |
| **Estado V1** | **ARCHIVED** — todas son `NoindexRouteNotice` («Sala amistad ya no se trabaja como destino separado») o `Navigate` a `/chat/principal` |
| **Equivalente V2** | **MISSING** — V2 tiene `chat/salas` con `$threadId`, sin verticales por intención |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **NEEDS_OWNER_RECALL** |

**Evidencia:** A + B. `App.jsx:566-620`; `public/robots.txt` («Sala quedar ya archivada»). Documento: `DESACTIVACION_CHAT_GLOBAL.md` (D).

**Pregunta para el owner:** ¿la consolidación en una sola sala fue una decisión de producto (concentrar actividad) o una retirada por falta de masa crítica? La respuesta cambia si «quedar ya» merece volver como **filtro** dentro de la sala principal en vez de como sala.

---

## F-15 · Canales destacados (publicidad)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Canales Destacados» |
| **Descripción** | Anuncios/promos curados por admin (título, descripción, imagen o embed, enlace externo, aviso +18 con desenfoque) con contador de clics y reordenación |
| **Ruta / componente** | `services/featuredAdsService.js` (320 líneas), `components/featured/*`, `AdminFeaturedAdsPanel` |
| **Quién podía usarlo** | Ver: todos los del chat. Crear: admin |
| **Estado V1** | **ACTIVE** — montado en `ChatPage` y abierto desde la barra inferior; CRUD real en `featured_ads` (Firestore y Supabase) |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **MEDIUM** (monetización) |
| **Recomendación** | **NEEDS_OWNER_RECALL** |

**Evidencia:** A. `ChatPage.jsx:8248-8253`, `:8570`; `AdminPage.jsx:2035`; `featuredAdsService.js:25,134-168,305-311`.

**Riesgo heredado:** `src/data/featuredChannels.json` contiene **anuncios de ejemplo** (incluido un enlace a `t.me/tu_canal` y un vídeo de broma) que se sirven como *fallback* cuando Firestore no devuelve anuncios activos (`featuredAdsService.js:99-103,158`). Es contenido ficticio visible en producción: cualquier recuperación debe prohibirlo.

---

## F-16 · Recompensas

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Recompensas» |
| **Descripción** | Siete tipos concedidos manualmente por admin: Premium 1 mes, verificación 1 mes, avatar especial, usuario destacado, moderador 1 mes, PRO, acceso a fotos en chat. Motivos: top activo, top mensajes, top foro, útil, constructor de comunidad, embajador, reconocimiento PRO, actividad de fotos |
| **Ruta / componente** | `services/rewardsService.js` (780 líneas), `components/rewards/*`, panel en `AdminPage` |
| **Estado V1** | **ACTIVE** para concesión manual; **el aviso al usuario está inerte con Supabase** |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **REIMAGINE** |

**Evidencia:** A. `rewardsService.js:29-37,42-52,141-207,215-291`; `RewardUserModal.jsx:20-54`; `AdminPage.jsx:2017-2030`; `App.jsx:217-352` con la guarda `if (isSupabaseAuthEnabled() || !user?.id ...) return;` en `:225,253`.

**Observación:** existe un motivo de recompensa llamado **`top_forum`** (`:42-52`) — una recompensa que sólo tenía sentido con F-01 vivo. El sistema de recompensas conserva la huella de funcionalidades ya apagadas.

---

## F-17 · Premium

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Chactivo Premium» |
| **Descripción** | Página de planes con lista de beneficios: chat ilimitado, verificación prioritaria, eventos exclusivos, badge, salas VIP, soporte prioritario |
| **Ruta / componente** | `/premium` → `PremiumPage` (registrados) / aviso noindex (invitados) |
| **Estado V1** | **PARTIAL / visual only** — «Chactivo Premium en preparación», «El precio se definirá cuando exista checkout»; ningún proveedor de pago en el repositorio |
| **Equivalente V2** | **PARTIAL** — existe lógica de plan (`free`/`premium`) y Pase de Álbum, sin compra |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **NEEDS_OWNER_RECALL** |

**Evidencia:** A. `PremiumPage.jsx:20-27,29-35,83-88,133-136,168-170`; `App.jsx:660-667`; `v2-integration/approved/src/proposals/album.ts:6,23`.

**Nota:** tres de los seis beneficios prometidos (verificación prioritaria, eventos exclusivos, salas VIP) corresponden a funcionalidades **que hoy no existen** (F-11, F-18, F-14). La lista de Premium es, en parte, el catálogo de lo no construido.

---

## F-18 · Insignia de participación

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Insignia de participación» |
| **Descripción** | Insignia automática por **30 días consecutivos** de acceso; se pierde tras 4 días sin entrar. Declara explícitamente: «no verifica identidad ni garantiza seguridad» |
| **Ruta / componente** | `components/verification/*`, `services/verificationService.js`; visible en perfil y junto al nombre en el chat |
| **Estado V1** | **ACTIVE** (automática, sin intervención) |
| **Equivalente V2** | **MISSING** (V2 no tiene insignia de racha) |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** |

**Evidencia:** A. `verificationService.js:113-115`; `VerificationExplanationModal.jsx:15-18`; `ProfilePage.jsx:453-456`.

**Motivo:** el nombre «verificación» prometía confianza y entregaba constancia de asistencia. V2 construye confianza sobre foto y consentimiento; recuperar la racha reintroduciría la ambigüedad.

---

## F-19 · Tickets de soporte

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Soporte» / tickets |
| **Descripción** | Sistema completo de tickets: estados, prioridades, categorías, hilos de mensajes, respuestas rápidas, log de acciones, panel de admin dedicado |
| **Ruta / componente** | Crear: `CreateTicketModal` desde `ProfilePage`. Gestionar: `/admin/tickets`, `/admin/tickets/:ticketId` |
| **Estado V1** | **ACTIVE** — `ticketService.js` (1.121 líneas) |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **RECOVER** (decidir si V2 lo necesita antes de abrir tráfico real) |

**Evidencia:** A. `ticketService.js:81-117,139,232`; `CreateTicketModal.jsx:26`; `ProfilePage.jsx:447`; rutas `/admin/tickets*` en `src/App.jsx`.

**Por qué está en este inventario:** no está «olvidado» en V1 — está **ausente** en V2. Es el único canal de soporte humano que el producto ha tenido, y su pérdida se nota precisamente cuando algo falla.

---

## F-20 · Compartir contacto con consentimiento

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Compartir contacto» (mutuo) |
| **Descripción** | Solicitud de intercambio de contacto dentro del chat privado, con aceptación explícita y bloqueo hasta que exista consentimiento (`PRIVATE_CONTACT_LOCKED`) |
| **Ruta / componente** | `PrivateChatWindowV2.jsx` (usado por `GlobalPrivateChatWindow`), `socialService.js:1006,1131` |
| **Estado V1** | **ACTIVE** |
| **Equivalente V2** | **PARTIAL** — V2 tiene solicitudes/revelado de foto con consentimiento, pero no intercambio de contacto declarado |
| **Valor potencial** | **MEDIUM** |
| **Recomendación** | **MERGE_WITH_V2_FEATURE** |

**Evidencia:** A. `PrivateChatWindowV2.jsx:1323,1358`; `socialService.js:1006,1131`.

---

## F-21 · «Gente cerca» por GPS / distancia

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Usuarios Cercanos» / «Personas cerca» / insignia de distancia |
| **Descripción** | Aproximación por ubicación con distancia en km |
| **Ruta / componente** | `NearbyUsersModal`, `DistanceBadge`, `LocationPermissionBanner`, `geolocationService.js` |
| **Estado V1** | **DEAD_CODE por interruptor de seguridad** — `EXACT_GEOLOCATION_DISABLED = true`; `checkLocationPermission()` devuelve siempre `'denied'`; ningún módulo lo importa; el modal dice «Esta función está pausada para proteger tu privacidad» y el lobby lo corta con «Próximamente» |
| **Equivalente V2** | **REPLACED** — sólo comuna declarada: «Sólo mostramos la comuna que cada persona decide compartir. Nunca distancias ni ubicación exacta» (`personas.tsx:262`) |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** |

**Evidencia:** A + C. `geolocationService.js:9,56`; `NearbyUsersModal.jsx:24-32`; `LobbyPage.jsx:148-160`; `DistanceBadge.jsx` y `LocationPermissionBanner.jsx` sin importadores.

**Lo que sí sigue vivo:** la comuna como señal social (`ChatPage.jsx:8074-8075` «Cerca de ti: N»). Esa parte no es una funcionalidad olvidada, y V2 ya la conserva con un límite más estricto.

---

## F-22 · Companion AI (widget de sala)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Companion» |
| **Descripción** | Mensajes de acompañamiento generados según el tono de la sala y sugerencias locales |
| **Ruta / componente** | `components/chat/CompanionWidget.jsx`, `hooks/useCompanionAI.js`, `services/companionAIService.js` |
| **Estado V1** | **DEAD_CODE** — el widget y el hook no los importa nadie |
| **Equivalente V2** | **MISSING** (y el asistente V2 es informativo, no ambiental) |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** |

**Evidencia:** A + C.

---

## F-23 · Boost de engagement (vistas y likes inflados)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Engagement boost» |
| **Descripción** | Calcula y aplica vistas/likes «esperados» a tarjetas y opiniones, y genera mensajes de engagement |
| **Ruta / componente** | `services/engagementBoostService.js` (99 líneas) |
| **Estado V1** | **DEAD_CODE** — ningún importador |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** |

**Evidencia:** A + C. `engagementBoostService.js:25-69`.

**Motivo:** inflar métricas contradice el principio que V2 ya escribe en su interfaz («Sin actividad inventada»). El commit `a5f70786` («security: remove simulated activity and exposed credentials») documenta la retirada de esta familia.

---

## F-24 · Capa `chat2` (adaptador de servicios)

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «chat2» |
| **Descripción** | Contratos (`catalog.js`, `result.js`) + adaptadores reales que mapean servicios a un catálogo de capacidades |
| **Ruta / componente** | `src/contracts/chat2/*`, `src/integration/chat2/*` |
| **Estado V1** | **DEAD_CODE** — ningún componente de UI importa la capa |
| **Equivalente V2** | **REPLACED** por la arquitectura de propuestas/adaptadores de V2 |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** (evidencia histórica del intento de abstracción) |

**Evidencia:** C. Cero importadores de `integration/chat2` o `contracts/chat2` en JSX.

---

## F-25 · Verticales Gaming y Video chat

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Gaming», «Video chat gay» |
| **Descripción** | Landing propia + sala gaming con noches temáticas; landing de vídeo |
| **Ruta / componente** | `/gaming`, `/chat/gaming`, `/video-chat-gay` → redirect a `/chat/principal`; `GamingLandingPage.jsx` sin importadores |
| **Estado V1** | **PAUSED** (`robots.txt`, «BLOQUEO TEMPORAL 2026-03-06») |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **LOW** |
| **Recomendación** | **DISCARD** |

**Evidencia:** B + C. `App.jsx:457-459,623-624`; `public/robots.txt:50-56`; `GamingLandingPage.jsx` (0 importadores).

**Nota:** `GamingLandingPage.jsx:229` todavía navega a `/foro-gay`, que hoy es un redirect. Un enlace muerto de una página muerta.

---

## F-26 · Vertical hetero

| Campo | Valor |
|---|---|
| **Nombre antiguo** | «Hetero» |
| **Descripción** | Tres landings (`home`, `chat`, `amistad`) |
| **Ruta / componente** | `/hetero`, `/hetero/chat`, `/hetero/amistad` → `HeteroLandingPage` |
| **Estado V1** | **PARTIAL** — las rutas renderizan, pero están excluidas de indexación («vertical hetero en trabajo») |
| **Equivalente V2** | **MISSING** |
| **Valor potencial** | **LOW** |
| **Recomendación** | **NEEDS_OWNER_RECALL** |

**Evidencia:** B. `App.jsx:390-395`; `public/robots.txt:58-60`.

---

# 3 · Patrones transversales

Cinco patrones explican casi todas las fichas. No son observaciones sueltas: son la razón por la que el legado parece «lleno de funcionalidades» y el producto se siente vacío.

## 3.1 · Backend completo, superficie desconectada

El patrón dominante. Foro (F-01), Estados (F-08), Eventos (F-11), Baúl (F-06), Esencias (F-07): **servicio y tablas existen; la interfaz que los usa, no**. La pregunta «¿estaba implementado?» tiene dos respuestas correctas a la vez: sí en datos, no en producto.

## 3.2 · El apagado se hizo por redirect, no por retirada

`/anonymous-forum`, `/foro-gay`, `/gaming`, `/video-chat-gay`, `/chat/amistad`, `/chat/quedar-ya`, `/chat/global`, `/chat/conversas-libres` siguen declaradas. El código las conserva «por compatibilidad» y la documentación las marca «TEMPORAL (2026-03-06)». Siete meses después, lo temporal es el estado.

## 3.3 · Funcionalidades gobernadas por banderas de dos valores

Sólo hay **dos** banderas en `src/config/featureFlags.js`: `ENABLE_BAUL = false` y `ENABLE_PRIVATE_TYPING = false`. Todo lo demás se apagó editando rutas y condicionales. Consecuencia: **no existe un inventario de lo apagado**; el inventario hay que reconstruirlo leyendo (este documento).

## 3.4 · Contenido inventado conviviendo con producto real

Comentarios de perfil hardcodeados (F-10), vídeos destacados ficticios (F-13), anuncios de ejemplo como *fallback* (F-15), boost de métricas (F-23), respuestas y votos simulados en el detalle del foro (§1.3). El propio código ya declara el principio contrario («Sin actividad inventada: solo verás señales declaradas por cada persona», `BaulSection.jsx:795`), lo que demuestra que la retirada fue consciente y parcial.

## 3.5 · La documentación promete más de lo que el código entrega

Ejemplo limpio: `PremiumPage.jsx:20-27` vende «verificación avanzada prioritaria», «acceso a eventos exclusivos» y «salas privadas VIP»; ninguna de las tres existe. El `SaludMentalModal` ofrece una sala de apoyo que es una página que dice no ser una sala. **La documentación histórica no es prueba de nada**: en este repositorio, varias veces es el anuncio de lo que no se llegó a hacer.

---

# 4 · Lo que V2 ya cubre (para no reabrir)

| Idea del legado | Dónde vive en V2 |
|---|---|
| Salas de chat y chat privado | `/_app/chat/salas`, `/_app/chat/privados`, `/$threadId` |
| Solicitudes de conversación con consentimiento | `/_app/chat/solicitudes`, `RevealRequests.tsx` |
| OPIN (publicar intención, responder, reportar) | `/_app/opin`, `/$opinId`, `/new` |
| Esencias (como feed de texto) | `/_app/esencias` |
| Descubrimiento de personas + comuna declarada | `/_app/personas`, `/_app/u/$personId` |
| Bloqueos | `/_app/ajustes/bloqueos` |
| Notificaciones in-app y preferencias | `/_app/notificaciones`, `NotificationOptIn.tsx` |
| Perfil, álbum y Pase de Álbum | `/_app/perfil`, `AlbumPanel.tsx` |
| Asistente informativo con KB cerrada | `src/server/assistant/*` (apagado por diseño) |
| Modelo de confianza por foto/consentimiento | `incorporacion/foto`, `propsals/album.ts` |

---

# 5 · Las cuatro agrupaciones

## 5.1 · TOP CANDIDATES TO RECOVER

Criterio: existe casi todo, el coste de recuperación es bajo, el valor es alto y no contradice ninguna regla de V2.

1. **F-08 · Estados 24 h con reacciones** — pieza completa y efímera por diseño; no hay nada equivalente en V2. **La más barata de todas.**
2. **F-01 · Foro Anónimo** — el producto que el owner recuerda; volver a la idea, no al código. Exige moderación y denuncia dentro del foro, que V1 no tenía.
3. **F-12 · Rondas temáticas programadas** — sin backend: una tabla de temas y un reloj; da razones para volver a una hora concreta.
4. **F-02 · Centro de Salud Mental** — no como pantalla, sino como **decisión**: qué se ofrece de verdad cuando alguien pide ayuda. Es el marco donde viven F-03, F-04 y F-05.

## 5.2 · INTERESTING BUT NEEDS OWNER MEMORY

Criterio: hay evidencia real, pero la decisión depende de algo que sólo el owner sabe (intención de producto, apetito comercial, tolerancia al riesgo).

- **F-06 · Baúl** — ¿el descubrimiento por tarjeta/like/match sigue siendo el producto, o V2 lo sustituyó conscientemente por `personas` + consentimiento?
- **F-14 · Salas por intención** — ¿«quedar ya» se retiró por decisión o por falta de masa? Determina si vuelve como sala o como filtro.
- **F-11 · Eventos** — ¿los eventos con sala propia son el mecanismo de crecimiento elegido?
- **F-19 · Tickets de soporte** — ¿V2 necesita soporte humano in-product antes de abrir tráfico real?
- **F-15 · Canales destacados** — ¿la publicidad sigue siendo línea de ingreso?
- **F-16 · Recompensas** — ¿se recupera el reconocimiento manual (y con él `top_forum`)?
- **F-17 · Premium** — qué se vende, cuando exista checkout, y con qué beneficios que hoy no existen.
- **F-20 · Compartir contacto** — ¿se quiere conservar el intercambio explícito además del revelado de fotos?
- **F-04 / F-05 · Psicólogo e IA de apoyo** — decisión legal y de responsabilidad, no técnica.
- **F-26 · Vertical hetero** — si sigue en trabajo o se retira.

## 5.3 · ALREADY COVERED BY V2

- **F-07 · Esencias** — existe como feed de texto; **lo único perdido es la caducidad y el sentido de presencia**.
- **F-09 · Favoritos** — V2 ya lo declara pendiente en `personas.tsx:20`; no es un descubrimiento nuevo.
- **F-21 · Comuna / «gente cerca»** — V2 conserva la comuna y descarta la distancia: decisión ya tomada y escrita.
- OPIN, salas, privados, solicitudes, bloqueos, notificaciones, perfil, álbum, asistente.

## 5.4 · LEGACY TO DISCARD

Criterio: contenido inventado, promesa vacía o función que contradice las reglas de V2.

- **F-10 · Comentarios de perfil** (mock hardcodeado).
- **F-13 · Videos destacados** (contenido ficticio, sin reproductor).
- **F-18 · Insignia de participación** (se llamaba verificación y no verificaba).
- **F-22 · Companion AI** (huérfano).
- **F-23 · Boost de engagement** (inflado de métricas).
- **F-24 · Capa `chat2`** (abstracción sin consumidores).
- **F-25 · Gaming / Video chat** (pausado, landings huérfanas).
- **F-21 · GPS y distancia** (interruptor de privacidad, correcto y bien documentado).
- **Restos**: `ForumThreadDetailPage.jsx` (0 bytes), `ChatPage.backup.jsx`, `LobbyPage.jsx.backup`, `LobbyPage.new.jsx`, `photoUploadService.BACKUP/OPTIMIZADO`, `presenceService.js.disabled`, `botCoordinator.js.backup`, `multiProviderAIConversation.js.backup`, páginas regionales sin importadores (`ArgentinaLandingPage`, `BrazilLandingPage`, `MexicoLandingPage`, `GamingLandingPage`, `SpainLandingPageSimple`).

---

# 6 · Respuesta corta al owner

Sí existía un foro anónimo. Se llamaba **«Foro Anónimo»** en su página y **«Foro de Apoyo»** en el lobby, vivía en `/anonymous-forum` y `/foro-gay`, tenía cinco categorías (una de ellas **Apoyo Emocional**), respuestas con menciones, votos, moderación de admin y persistencia real en tres tablas. Se leía sin cuenta y se escribía con cuenta, mostrando «Usuario Anónimo #N» aunque la base de datos sí sabía quién era.

Lo apagaron el **2026-03-06** con un redirect marcado como «temporal», y el lobby cambió la tarjeta horizontal del foro por la de OPIN. Siete meses después el redirect sigue ahí.

Alrededor del foro había un segundo producto, hoy invisible: un **Centro de Salud Mental** con cuatro puertas —sala de apoyo anónima, IA de apoyo, foro y psicólogo—, las cuatro cerradas, cada una con su propio mensaje de «no disponible».

Y había dos funcionalidades terminadas que nadie llegó a ver: los **Estados de sala de 24 h con reacciones** y las **rondas temáticas cada tres horas**. La primera está completa de punta a punta. La segunda no necesita backend.

---

# 7 · Veredicto

`CHACTIVO_V1_FORGOTTEN_FEATURES_AUDIT_READY`

26 funcionalidades reconstruidas con evidencia localizada; ninguna implementada, ninguna migrada, ningún archivo de V1 o V2 modificado, sin backend, sin SQL, sin Production, sin deploy, sin commit.

La lista se entrega al owner. **No se implementará ninguna funcionalidad recuperada sin autorización explícita.**
