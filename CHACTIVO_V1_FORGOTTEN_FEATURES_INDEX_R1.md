# CHACTIVO — ÍNDICE DE FUNCIONALIDADES OLVIDADAS DE V1 (R1)

**Estado:** `DESIGN/RESEARCH ONLY` · sin implementación, sin cambios, sin deploy, sin commit.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`.
**Documento hermano (detalle y evidencia):** `CHACTIVO_V1_FORGOTTEN_FEATURES_AUDIT_R1.md`.

> V1 es **evidencia histórica**, no fuente canónica. Este índice sirve para que el owner elija **ideas**, no para reutilizar código. Nada se implementa sin autorización explícita.

---

# 1 · Tabla resumen

Leyenda de columnas:
- **V1**: `ACTIVE` · `PARTIAL` · `DEAD_CODE` · `ARCHIVED` · `PAUSED` · `UNKNOWN`
- **V2**: `EXISTS` · `PARTIAL` · `MISSING` · `REPLACED`
- **Valor**: `HIGH` · `MEDIUM` · `LOW`
- **Rec.**: `RECOVER` · `REIMAGINE` · `MERGE_WITH_V2_FEATURE` · `DISCARD` · `NEEDS_OWNER_RECALL`

| ID | Funcionalidad | Ruta / componente | Visibilidad | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|---|---|
| **F-01** | **Foro Anónimo** («Foro de Apoyo») | `/anonymous-forum`, `/foro-gay` → redirect · `AnonymousForumPage` (sin importadores) | Lectura pública · escritura con cuenta · anonimato sólo en pantalla | **DEAD_CODE** | MISSING | **HIGH** | **RECOVER** |
| **F-02** | **Centro de Salud Mental** | `SaludMentalModal` montado pero sin tarjeta que lo abra | Registrados | **DEAD_CODE** | MISSING | **HIGH** | **REIMAGINE** |
| F-03 | Sala de Apoyo Anónima | `/anonymous-chat` (viva) · `AnonymousChatPage` informativa | Pública, sin chat real | PARTIAL | MISSING | MEDIUM | REIMAGINE |
| F-04 | «Habla con un Psicólogo» | opción del `SaludMentalModal` | Registrados (nunca) | DEAD_CODE | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| F-05 | «Chat con IA de Apoyo» | opción del `SaludMentalModal` | Registrados (nunca) | DEAD_CODE | PARTIAL (asistente informativo, no de apoyo) | MEDIUM | NEEDS_OWNER_RECALL |
| **F-06** | **Baúl de Perfiles** (tarjeta, likes, matches, actividad) | `/baul` · `BaulPage` · `tarjetaService` | Cuenta · apagado por bandera | **DEAD_CODE** (`ENABLE_BAUL=false`) | PARTIAL (`/personas`) | **HIGH** | **REIMAGINE** |
| F-07 | Esencias (presencia ≤7 días) | `EsenciasColumn` (sin importadores) · `esenciasService` | Cuenta | DEAD_CODE | **REPLACED** (`/_app/esencias`, sin caducidad) | MEDIUM | MERGE_WITH_V2_FEATURE |
| **F-08** | **Estados de sala 24 h con reacciones** | `ChatStatesStrip` (0 importadores) · `chatStatesService` | Sala · efímero | **DEAD_CODE** | MISSING | **HIGH** | **RECOVER** |
| F-09 | Favoritos (máx. 15) | `FavoritesModal` · `socialService` | Cuenta | **ACTIVE** | PARTIAL (declarado pendiente) | LOW | MERGE_WITH_V2_FEATURE |
| F-10 | Comentarios de perfil | `ProfileComments` con mocks hardcodeados | Cuenta (simulado) | PARTIAL | MISSING | LOW | **DISCARD** |
| F-11 | Eventos con sala automática | `eventosService` · admin sí, UI huérfana · sin ruta | — | PARTIAL | MISSING | MEDIUM | REIMAGINE |
| **F-12** | **Rondas temáticas programadas** | `scheduledEvents.js` · `EventsCalendar` (cadena cortada) | — | **DEAD_CODE** | MISSING | MEDIUM | **RECOVER** |
| F-13 | Videos destacados (hardcodeados) | `VideoSection` en `LobbyPage.jsx.backup` | — | DEAD_CODE | MISSING | LOW | **DISCARD** |
| F-14 | Salas por intención (amistad, «Quedar Ya», libres, global, gaming) | `/chat/*` → aviso o redirect | — | ARCHIVED | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| F-15 | Canales destacados (publicidad) | `featuredAdsService` · `ChatPage` | Dentro del chat | **ACTIVE** | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| F-16 | Recompensas manuales | `rewardsService` · panel admin | Otorga admin · aviso inerte con Supabase | ACTIVE | MISSING | MEDIUM | REIMAGINE |
| F-17 | Premium | `/premium` | Registrados | PARTIAL (sin checkout) | PARTIAL (plan, sin compra) | MEDIUM | NEEDS_OWNER_RECALL |
| F-18 | Insignia de participación (30 días) | `verificationService` | Visible en perfil/chat | **ACTIVE** | MISSING | LOW | **DISCARD** |
| F-19 | Tickets de soporte | `CreateTicketModal` · `/admin/tickets*` | Todos / admin | **ACTIVE** | MISSING | MEDIUM | **RECOVER** |
| F-20 | Compartir contacto con consentimiento | `PrivateChatWindowV2` · `socialService` | Privado mutual | **ACTIVE** | PARTIAL | MEDIUM | MERGE_WITH_V2_FEATURE |
| F-21 | «Gente cerca» por GPS / distancia | `geolocationService` (interruptor apagado) | — | DEAD_CODE | **REPLACED** (sólo comuna) | LOW | **DISCARD** |
| F-22 | Companion AI de sala | `CompanionWidget` (0 importadores) | — | DEAD_CODE | MISSING | LOW | **DISCARD** |
| F-23 | Boost de engagement (métricas infladas) | `engagementBoostService` (0 importadores) | — | DEAD_CODE | MISSING | LOW | **DISCARD** |
| F-24 | Capa `chat2` (contratos + adaptadores) | `contracts/chat2`, `integration/chat2` | — | DEAD_CODE | REPLACED (propuestas V2) | LOW | **DISCARD** |
| F-25 | Gaming / Video chat | `/gaming`, `/chat/gaming`, `/video-chat-gay` → redirect | — | PAUSED | MISSING | LOW | **DISCARD** |
| F-26 | Vertical hetero | `/hetero`, `/hetero/chat`, `/hetero/amistad` | Renderiza · excluida de indexación | PARTIAL | MISSING | LOW | NEEDS_OWNER_RECALL |

**Totales:** 26 funcionalidades · 5 `DEAD_CODE` de alto interés · 6 `ACTIVE` · 9 en la lista de descarte.

---

# 2 · El caso clave: Foro Anónimo (F-01)

| Pregunta | Respuesta (evidencia en el audit, §1) |
|---|---|
| **Nombre** | «Foro Anónimo» en su página · «Foro de Apoyo» en el lobby · SEO «Foro Gay Chile Anónimo» |
| **Ruta** | `/anonymous-forum`, `/foro-gay` — hoy **redirigen** a `/chat/principal` (`App.jsx:629-632`) |
| **Cuándo se apagó** | **2026-03-06**, marcado «TEMPORAL» en `sitemap.xml:82` y `robots.txt:52-53`; sigue apagado |
| **Estructura** | Listado + filtro por categoría + orden + modal de creación + detalle con respuestas |
| **Categorías** | Apoyo Emocional · Recursos · Experiencias · Preguntas · Logros |
| **Anonimato** | **Aparente**: se muestra «Usuario Anónimo #N»; la base de datos guarda `author_id → profiles` |
| **Escritura** | Sólo cuenta registrada (invitados y anónimos rechazados) |
| **Lectura** | Pública (RLS a `anon`) |
| **Respuestas / votos** | Backend completo (`forumService`, RPC `toggle_forum_vote`); **la UI de detalle simula** (estado local, sin escritura) |
| **Moderación** | Panel de admin completo; **sin botón de denuncia dentro del foro** |
| **Persistencia** | `forum_threads`, `forum_replies`, `forum_votes` + contadores + realtime |
| **Equivalente V2** | **Ninguno** |

**Estado real:** la página es código muerto (0 importadores), el detalle sigue montado en `/thread/:threadId`, el servicio está intacto y la base de datos está desplegada. Es la funcionalidad del legado que más se parece a un producto terminado, y la que más claramente se apagó por decisión, no por falta de código.

---

# 3 · Las cuatro agrupaciones

## 3.1 · TOP CANDIDATES TO RECOVER

| Orden | ID | Por qué |
|---|---|---|
| 1 | **F-01 · Foro Anónimo** | Es lo que el owner recordaba; concepto claro, demanda conocida, rehacer es más barato que inventar |
| 2 | **F-08 · Estados 24 h** | Pieza completa de punta a punta, efímera por diseño, **sin equivalente en V2** |
| 3 | **F-12 · Rondas temáticas** | **Cero backend**: temas + reloj; devuelve razones para volver |
| 4 | **F-02 · Centro de Salud Mental** | El marco de producto para apoyo; en V2 no existe nada equivalente |
| 5 | **F-19 · Tickets de soporte** | Canal humano ya construido; V2 no tiene ninguno |

## 3.2 · INTERESTING BUT NEEDS OWNER MEMORY

| ID | La decisión que sólo el owner puede tomar |
|---|---|
| **F-06 · Baúl** | ¿Tarjeta + like + match sigue siendo el modelo de descubrimiento, o se abandonó a favor de `personas` + consentimiento? |
| **F-14 · Salas por intención** | ¿Se consolidaron por estrategia o por falta de masa? Decide si «Quedar Ya» vuelve como sala o como filtro |
| **F-11 · Eventos** | ¿Los eventos con sala propia son el mecanismo de crecimiento elegido? |
| **F-15 · Canales destacados** | ¿La publicidad sigue siendo línea de ingreso? (y retirar los anuncios de ejemplo) |
| **F-16 · Recompensas** | ¿Se mantiene el reconocimiento manual por parte del staff? |
| **F-17 · Premium** | Qué se venderá y con qué beneficios reales (tres de los prometidos no existen) |
| **F-04 / F-05 · Psicólogo e IA de apoyo** | Decisión legal y de responsabilidad, no técnica |
| **F-26 · Vertical hetero** | ¿Sigue en trabajo o se retira? |
| **F-20 · Compartir contacto** | ¿Se conserva además del revelado de fotos? |

## 3.3 · ALREADY COVERED BY V2

| ID | Cobertura en V2 | Lo que se perdió |
|---|---|---|
| F-07 · Esencias | `/_app/esencias` | **La caducidad** (7 días) y el sentido de «estoy aquí ahora» |
| F-09 · Favoritos | `personas` lo declara pendiente (`personas.tsx:20`) | Nada; ya está en el backlog de V2 |
| F-20 · Contacto | Solicitudes/revelado con consentimiento | El intercambio explícito de contacto |
| F-21 · Cercanía | Comuna declarada (`personas.tsx:262`) | Distancia exacta — **correcto descartarla** |
| — | OPIN · salas · privados · solicitudes · bloqueos · notificaciones · perfil · álbum · asistente | — |

## 3.4 · LEGACY TO DISCARD

| ID | Motivo |
|---|---|
| F-10 · Comentarios de perfil | Contenido inventado hardcodeado |
| F-13 · Videos destacados | Contenido ficticio, sin reproductor |
| F-18 · Insignia de participación | Se llamaba «verificación» y sólo medía constancia |
| F-21 · GPS / distancia | Interruptor de privacidad: V2 ya decidió (comuna, nunca distancia) |
| F-22 · Companion AI | Huérfano, sin consumidores |
| F-23 · Boost de engagement | Inflado de métricas: contradice «sin actividad inventada» |
| F-24 · Capa `chat2` | Abstracción sin consumidores; V2 ya tiene propuestas/adaptadores |
| F-25 · Gaming / Video chat | Pausado; landings huérfanas que enlazan a redirects |
| — | Restos: `ForumThreadDetailPage.jsx` (0 bytes), `*.backup`, `*.new`, `presenceService.js.disabled`, landings regionales sin importadores |

---

# 4 · Lo que el owner debe saber antes de elegir

1. **La mayoría de lo «olvidado» no está roto: está desconectado.** Servicios y tablas existen; las pantallas que los usan no se montan. Recuperar no es reconstruir.
2. **El apagado se hizo con redirects marcados «temporal».** Siete meses después, los redirects siguen en producción y siguen declarados en `App.jsx`.
3. **El legado tiene contenido inventado.** Antes de recuperar cualquier superficie, comprobar que no arrastra mocks (foro, comentarios, anuncios, métricas).
4. **Nada de lo recuperado debe heredar la arquitectura de V1.** De V1 se recoge la idea; la implementación se hace en V2 (consentimiento, sin simulación, sin datos personales innecesarios).
5. **Hay decisiones que no son técnicas:** psicólogo, IA de apoyo y vertical hetero tienen implicaciones legales y de responsabilidad.

---

# 5 · Veredicto

`CHACTIVO_V1_FORGOTTEN_FEATURES_AUDIT_READY`

Índice y auditoría entregados. **Ninguna funcionalidad implementada, ningún archivo de V1 o V2 modificado, sin backend, sin SQL, sin Production, sin deploy, sin commit.**

**Se detiene aquí.** La recuperación de cualquiera de las funcionalidades enumeradas requiere autorización explícita del owner.
