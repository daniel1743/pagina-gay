# V2 · INVENTARIO DE CAPACIDADES DEL PANEL ADMIN V1

**Modo:** `AUDIT / PRODUCT_ARCHAEOLOGY / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Parte de:** `V2_ADMIN_PANEL_V1_TO_V2_CAPABILITY_AUDIT_R1.md`
**Propuesta:** `V2_ADMIN_PANEL_V2_MODULE_PROPOSAL_R1.md`

> Inventario de lo que el panel V1 **hace hoy**, no de lo que V2 debería hacer. No se elimina nada, no se modifica nada. Toda afirmación va con ruta física.

---

# 0 · Alcance medido

| | |
|---|---|
| Rutas administrativas | **4** |
| Pestañas en el panel principal | **15** (+2 anidadas) |
| Componentes de panel | **25** |
| Servicios implicados | **16** |
| Capacidades inventariadas | **50** |
| Clasificaciones `DROP_LEGACY` | **6** |
| Clasificaciones `OWNER_DECISION` | **12** |
| Hallazgos de seguridad | **10** |

**Superficie total:** 11.905 líneas en archivos exclusivamente administrativos (`src/pages/Admin*.jsx`, `src/components/admin/`, `src/services/admin*.js`), sin contar los servicios compartidos que el panel consume.

**Método y límite honesto:** se leyeron íntegros `adminService.js` (631), `firestore.rules` (autoridad) y las rutas; el resto del panel se levantó por pestañas, manejadores, exportaciones de servicio e imports. La cobertura es **completa a nivel de capacidad** —toda pestaña, todo manejador, todo servicio—, pero el detalle interno de cuatro paneles (C-44 asistente, C-08 feature pulse, C-43 historial, C-45 moderación IA) se apoya en su nombre, su servicio y su punto de montaje, no en la lectura línea a línea de su cuerpo. Se marca para no vender más profundidad de la que hay.

---

# 1 · Dónde vive el panel V1

## 1.1 Rutas

`src/App.jsx:669-697`

| Ruta | Componente | Línea |
|---|---|---|
| `/admin` | `AdminPage` | `App.jsx:669-672` |
| `/admin/tickets` | `AdminTicketsPage` | `App.jsx:677-680` |
| `/admin/tickets/:ticketId` | `TicketDetailPage` | `App.jsx:685` |
| `/admin/cleanup` | `AdminCleanup` | `App.jsx:693-696` |

Las cuatro van envueltas en `MainLayout` salvo `AdminCleanup`, que se monta desnuda (`App.jsx:696`) — sin navegación, pero tampoco sin guarda propia distinta.

## 1.2 Archivos

| Pieza | Ruta | Líneas |
|---|---|---|
| Panel principal | `src/pages/AdminPage.jsx` | 3188 |
| Lista de tickets | `src/pages/AdminTicketsPage.jsx` | 613 |
| Limpieza de spam | `src/pages/AdminCleanup.jsx` | 253 |
| Servicio de acciones admin | `src/services/adminService.js` | 631 |
| Feature pulse | `src/services/adminFeaturePulseService.js` | 220 |
| Historial de sala | `src/services/adminRoomHistoryService.js` | 30 |
| Debugger | `src/utils/adminDebugger.js` | — |
| Paneles | `src/components/admin/*.jsx` | 25 archivos |

## 1.3 Reglas y autoridad

`firestore.rules` — la autoridad **real**, aplicada por el servidor:

- `isAdmin()` — `:33-40`
- `isAdminOrSupport()` — `:43-51`
- `isSuperAdmin()` — `:54-57`
- `isVerifiedAdmin()` — `:60-62`

## 1.4 Dependencias Firebase

Cuatro archivos importan Firebase directamente: `AdminPage.jsx`, `AdminCleanup.jsx`, `AdminChatWindow.jsx` y `adminService.js`, todos contra `firebase/firestore` y `@/config/firebase`. El resto va por servicios.

Servicios del panel y su cobertura Supabase (ramas `isSupabaseAuthEnabled()`):

| Servicio | Ramas Supabase | Líneas | Lectura |
|---|---:|---:|---|
| `adminService` | **0** | 631 | Sólo Firebase |
| `opinService` | **0** | 1662 | Sólo Firebase |
| `chactivoAssistantService` | **0** | 210 | Sólo Firebase |
| `adminFeaturePulseService` | **0** | 220 | Sólo Firebase |
| `adminRoomHistoryService` | **0** | 30 | Sólo Firebase |
| `ticketService` | 19 | 1121 | Doble |
| `forumService` | 16 | 642 | Doble |
| `analyticsService` | 13 | 990 | Doble |
| `userService` | 13 | 712 | Doble |
| `eventosService` | 11 | 530 | Doble |
| `rewardsService` | 10 | 780 | Doble |
| `featuredAdsService` | 9 | 320 | Doble |
| `systemNotificationsService` | 9 | 604 | Doble |
| `reportService` | 5 | 120 | Doble |
| `topParticipantsService` | 2 | 840 | Doble |
| `moderationService` | 1 | 251 | Casi sólo Firebase |

## 1.5 RPC administrativas ya existentes en Supabase

`supabase/migrations/*.sql`:

```
admin_broadcast_system_notification   admin_delete_public_message
admin_create_moderation_action        admin_delete_public_messages
admin_create_reward                   admin_revoke_moderation_action
admin_update_report_status            admin_revoke_reward
```

**Ocho RPC ya escritas.** No cubren tickets, foro, eventos, anuncios, roles ni identidad.

---

# 2 · Inventario

Convención de `DATA_SOURCE`: `FS` = Firestore · `SB` = Supabase · `FS+SB` = ambas con rama. `WRITE_AUTHORITY` = dónde se aplica de verdad la autorización.

---

## 2.1 Dashboard (`AdminPage.jsx:1045-1252`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-01 KPIs en vivo | `AdminPage.jsx:353-388` | Cuenta usuarios activos, reportes, tickets y sanciones | FS `onSnapshot` | — | `REBUILD_FOR_SUPABASE` | Cuenta en cliente sobre colecciones completas | `analyticsService` Supabase | Lectura masiva de colecciones desde el navegador |
| C-02 Comparativa con ayer | `AdminPage.jsx:395-464` | Serie diaria y delta | SB `get_analytics_day` | — | `KEEP_V2` | La RPC existe y es la fuente correcta | `analyticsService` | Bajo |
| C-03 Alertas inteligentes | `components/admin/SmartAlerts.jsx` | Umbrales sobre métricas | Derivado | — | `ADAPT_V2` | Útil, pero sin contrato de umbrales | analytics | Bajo |
| C-04 Embudo de conversión | `ConversionFunnelPanel.jsx` | Etapas de registro | FS | — | `MERGE_WITH_OTHER_CAPABILITY` | Es analítica, no módulo propio | analytics | Bajo |
| C-05 Fuentes de tráfico | `TrafficSourcesChart.jsx` | Origen de visitas | FS | — | `MERGE_WITH_OTHER_CAPABILITY` | Ídem | analytics | Bajo |
| C-06 Distribución horaria | `TimeDistributionChart.jsx` | Uso por hora | FS | — | `MERGE_WITH_OTHER_CAPABILITY` | Ídem | analytics | Bajo |
| C-07 Contador de activos | `ActiveUsersCounter.jsx` | Presencia en tiempo real | FS | — | `ADAPT_V2` | V2 ya distingue presencia de participación | `realtime.*` | Bajo |
| C-08 Pulsos de uso | `AdminFeaturePulsePanel.jsx` | Qué features se usan | FS | — | `REBUILD_FOR_SUPABASE` | Servicio sin rama Supabase | `analyticsService` | Bajo |
| C-09 Exportar CSV | `AdminPage.jsx:848-861` | Vuelca la tabla a CSV | Cliente | — | `OWNER_DECISION` | Exporta PII sin política definida | — | **Alto**: exfiltración de datos de usuario |

## 2.2 Reportes (`AdminPage.jsx:1253-1362`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-10 Listar reportes | `AdminPage.jsx:353-388` | Cola de denuncias con estado | FS+SB | `firestore.rules` | `ADAPT_V2` | Cierto; debe resolverse con `safety.*` de V2 | `safety.listOwnReports` (distinto propósito) | Bajo |
| C-11 Cambiar estado de reporte | `adminService`/`reportService:631` → `updateReportStatus` | `pending → reviewing → resolved` | FS+SB | `admin_update_report_status` | `KEEP_V2` | La RPC existe y valida en servidor | RPC Supabase | Bajo |
| C-12 Abrir chat del reporte | `handleOpenChat:649` + `AdminChatWindow.jsx` | Ve el contexto conversacional de la denuncia | FS | `isAdminOrSupport` | `OWNER_DECISION` | Leer conversaciones privadas ajenas es la facultad más invasiva del panel | — | **Alto**: acceso a contenido privado |

## 2.3 Tickets (`AdminPage.jsx:1363-1473`, `AdminTicketsPage.jsx`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-13 Listar tickets | `AdminTicketsPage.jsx` | Cola con filtros y búsqueda | FS+SB | `firestore.rules:809` | `REBUILD_FOR_SUPABASE` | Tablas Supabase existen; falta RPC admin | `support.*` (§ spec staff) | Bajo |
| C-14 Cambiar estado de ticket | `handleUpdateTicketStatus:679` | `open→in_progress→waiting_user→resolved→closed` | FS+SB | `isAdminOrSupport` | `REBUILD_FOR_SUPABASE` | Semántica ya redefinida en la spec de staff | `staffResolve`/`staffClose` | Bajo |
| C-15 Respuestas rápidas | `QuickReplyButtons.jsx` | Plantillas de respuesta | Local | — | `ADAPT_V2` | Útil; hoy son constantes en cliente | — | Bajo |
| C-16 Cambiar username | `adminService.js:117-206` | Transacción que reescribe el índice `usernames` | FS | **Cliente** (`verifyAdminPermission`) | `REBUILD_FOR_SUPABASE` | Toca identidad; `adminService` no tiene rama Supabase | identidad V2 | **Alto**: escritura de identidad desde cliente |
| C-17 Cambiar email | `adminService.js:271-320` | Reescribe `users.email` | FS | **Cliente** | `OWNER_DECISION` | **No toca Firebase Auth**: el email de Auth y el de perfil divergen | identidad V2 | **Alto**: divergencia de identidad |
| C-18 Reset de límite de mensajes | `adminService.js:369-398` | Pone `messageCount: 0` | FS | **Cliente** | `MERGE_WITH_OTHER_CAPABILITY` | Es una sanción reversible, no una herramienta aparte | moderación | Bajo |
| C-19 Logs del ticket | `ticket_logs` / `LogEntry.jsx` | Historial de acciones | FS+SB | `firestore.rules` | `KEEP_V2` | Es la auditoría que la spec de staff ya exige | auditoría | Bajo |

## 2.4 Sanciones (`AdminPage.jsx:1474-1692`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-20 Sancionar usuario | `SanctionUserModal` + `handleSanctionFromReport:697` | Crea sanción con motivo y duración | FS+SB | `admin_create_moderation_action` | `KEEP_V2` | RPC existente con validación | RPC Supabase | Medio: alcance de la sanción debe ser explícito |
| C-21 Revocar sanción | `adminService.js:408-431` | Marca `revoked` con motivo (no borra) | FS+SB | `admin_revoke_moderation_action` | `KEEP_V2` | Diseño correcto: revoca, no elimina | RPC Supabase | Bajo |
| C-22 FAQ de sanciones | `SanctionsFAQ.jsx` | Texto de ayuda | Estático | — | `DROP_LEGACY` | Copy incrustado en el panel, no producto | — | Bajo |

## 2.5 Recompensas (`AdminPage.jsx:1693-2033`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-23 Otorgar recompensa | `handleSelectUserForReward:777` | Concede un beneficio temporal | FS+SB | `admin_create_reward` | `ADAPT_V2` | RPC existe; el catálogo de recompensas es producto, no panel | RPC Supabase | Medio: beneficio sin límite de repetición visible |
| C-24 Revocar recompensa | `handleRevokeReward:808` | Anula la concesión | FS+SB | `admin_revoke_reward` | `KEEP_V2` | RPC existente | RPC Supabase | Bajo |
| C-25 Buscar usuario para recompensa | `handleRewardUserSearch:785` | Busca por username | FS+SB | Lectura | `MERGE_WITH_OTHER_CAPABILITY` | Es el mismo buscador que Usuarios | `userService` | Bajo |

## 2.6 Canales destacados (`AdminPage.jsx:2034-2037`, `AdminFeaturedAdsPanel.jsx`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-26 CRUD de anuncios | `featuredAdsService.js:200-247` | Crea, edita y borra anuncios | FS+SB | `firestore.rules:735-749` | `OWNER_DECISION` | Ya decidido que «destacados» = publicidad, no feature social | — | Bajo |
| C-27 Reordenar anuncios | `featuredAdsService.js:248-305` | Cambia el orden de aparición | FS+SB | `isAdmin` | `MERGE_WITH_OTHER_CAPABILITY` | Parte del CRUD | — | Bajo |
| C-28 Activar/desactivar | `toggleFeaturedAdActive:239` | Enciende o apaga un anuncio | FS+SB | `isAdmin` | `MERGE_WITH_OTHER_CAPABILITY` | Ídem | — | Bajo |

## 2.7 Top participantes (`AdminPage.jsx:2038-2042`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-29 Ranking top 20 | `AdminTopParticipantsPanel.jsx`, `topParticipantsService.js` | Calcula y muestra los más activos | FS+SB | Lectura | `OWNER_DECISION` | Gamificación: puede o no ser producto V2 | `activity_ranking` | Medio: expone actividad de usuarios a terceros |

## 2.8 Foro (`AdminPage.jsx:2043-2564`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-30 Listar hilos | `AdminPage.jsx:2201` | Todos los hilos, incluidos anónimos | FS+SB | `isAdmin` | `ADAPT_V2` | El foro existe en V1 y está desconectado en V2 | feature nueva | **Alto**: desanomiza el foro anónimo |
| C-31 Editar hilo como admin | `updateThreadAsAdmin:2177` | Reescribe título y contenido | FS+SB | `isAdmin` | `OWNER_DECISION` | Reescribir la voz de un usuario | — | **Alto**: falsificación de autoría |
| C-32 Crear hilo como admin | `forumService.js:395-402` | Publica con `author_id` real pero **display anónimo** | FS+SB | `isAdmin` | `OWNER_DECISION` | Personal hablando como comunidad | — | **Alto**: autoría falsa |
| C-33 Borrar hilo | `deleteThreadAsAdmin:2303` | Elimina el hilo | FS+SB | `isAdmin` | `ADAPT_V2` | Moderación legítima; hoy borra sin rastro visible | moderación | Medio: borrado sin auditoría de contenido |
| C-34 Listar respuestas | `AdminPage.jsx:2431` | Todas las respuestas | FS+SB | `isAdmin` | `MERGE_WITH_OTHER_CAPABILITY` | Parte de la moderación del foro | moderación | Alto (anónimo) |
| C-35 Añadir respuesta como admin | `forumService.js:490-497` | Responde con display anónimo | FS+SB | `isAdmin` | `OWNER_DECISION` | Ídem C-32 | — | **Alto**: autoría falsa |
| C-36 Editar respuesta | `updateReplyAsAdmin:2412` | Reescribe una respuesta ajena | FS+SB | `isAdmin` | `OWNER_DECISION` | Ídem C-31 | — | **Alto** |
| C-37 Borrar respuesta | `deleteReplyAsAdmin:2530` | Elimina una respuesta | FS+SB | `isAdmin` | `ADAPT_V2` | Moderación legítima | moderación | Medio |

## 2.9 OPIN (`AdminPage.jsx:2565-2569`, `AdminOpinRepliesPanel.jsx`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-38 Responder OPINs como admin | `AdminOpinRepliesPanel.jsx` → `opinService` | Publica mensajes en el feed OPIN | **FS** | `firestore.rules` | `REBUILD_FOR_SUPABASE` | `opinService` (1662 líneas) no tiene ni una rama Supabase | OPIN V2 | Medio: contenido de staff en feed social |

## 2.10 Notificaciones (`AdminPage.jsx:2570-2916`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-39 Broadcast masivo | `systemNotificationsService.js:173-183` → `admin_broadcast_system_notification` | Envía a una audiencia | FS+SB | RPC | `ADAPT_V2` | RPC existe; la taxonomía V2 es de 19 eventos y esto no es uno | notificaciones V2 | Medio: mensaje masivo sin límite |
| C-40 Bienvenida retroactiva | `systemNotificationsService.js:546-556` | Envía «Ya estás dentro» a **todos** los registrados, prioridad high | FS+SB | RPC | `DROP_LEGACY` | Campaña de lanzamiento incrustada como herramienta permanente | — | Medio: blast irreversible |
| C-41 Formulario de notificación | `AdminPage.jsx:2861` | Audiencia, tipo, título, icono, link, prioridad | Cliente | RPC | `ADAPT_V2` | Copia libre arbitrio sobre 4 campos | notificaciones V2 | Bajo |

## 2.11 Analytics (`AdminPage.jsx:2917-3108`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-42 Analítica agregada | `AnalyticsCharts.jsx`, `analyticsService.js` | Series y comparativas | FS+SB | Lectura | `ADAPT_V2` | Existe en Supabase; sobra la ruta Firestore | `get_analytics_day` | Bajo |

## 2.12 Historial de sala (`AdminPage.jsx:3109-3112`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-43 Historial de sala | `AdminRoomHistoryPanel.jsx`, `adminRoomHistoryService.js:30` | Log de actividad por sala | **FS** | `isAdmin` | `OWNER_DECISION` | Servicio de 30 líneas, sin rama Supabase | — | **Alto**: historial de presencia y conversación |

## 2.13 Asistente IA (`AdminPage.jsx:3113-3125`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-44 Consultas sobre datos | `AdminAIInsightsPanel.jsx`, `chactivoAssistantService.js` | Pregunta en lenguaje natural sobre métricas | **FS** | Lectura | `OWNER_DECISION` | Ya existe contrato de asistente aparte | asistente V2 | Medio: consultas sobre datos de usuarios |

## 2.14 Moderación (`AdminPage.jsx:3126-3144`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-45 Alertas de moderación IA | `ModerationAlerts.jsx` | «Alertas automáticas de contenido sensible detectadas por ChatGPT» (`AdminPage.jsx:3139`) | FS | `isAdmin` | `OWNER_DECISION` | **Envía contenido de usuarios a un proveedor externo** | contrato de moderación | **Alto**: transferencia a tercero |

## 2.15 Eventos (`AdminPage.jsx:3145-3149`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-46 CRUD de eventos | `AdminEventosPanel.jsx`, `eventosService.js` | Crea y edita eventos | FS+SB | `isAdmin` | `ADAPT_V2` | Rama Supabase existe (11 ramas) | `events` | Bajo |

## 2.16 Identidad y roles (`adminService.js`, `AuthContext`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-47 Identidad genérica | `SupabaseAuthProvider.jsx:303-324` | Cambia el alias mostrado a `UsuarioNNNN` y lo restaura desde `localStorage` | Cliente | **Ninguna** | `DROP_LEGACY` | Sólo altera la vista; el UUID sigue siendo el del staff | — | **Alto**: atribución falsa, `localStorage` editable |
| C-48 Cambiar rol | `adminService.js:329-360` | `user → support → admin` sobre el documento del usuario | FS | **Cliente** + rules | `DROP_LEGACY` | Contradice AUTH-1/AUTH-2: rol en documento, sin segunda aprobación | `staff_memberships` | **Alto**: escalada de privilegios |
| C-49 Actualización en lote | `adminService.js:550-584` | Aplica campos arbitrarios a N usuarios | FS | **Cliente** | `DROP_LEGACY` | Sin lista blanca de campos | — | **Alto**: escritura masiva arbitraria |

## 2.17 Limpieza (`AdminCleanup.jsx`)

| CAPABILITY | V1_LOCATION | WHAT_IT_DOES | DATA_SOURCE | WRITE_AUTHORITY | V2_CLASSIFICATION | WHY | V2_DEPENDENCY | SECURITY_RISK |
|---|---|---|---|---|---|---|---|---|
| C-50 Borrado por patrones | `AdminCleanup.jsx:5-24, 29-33` | Borra mensajes que contengan cadenas concretas en salas fijas | FS | **Cliente** | `DROP_LEGACY` | Lista de spam hardcodeada; no es producto, es cirugía de un incidente | — | **Alto**: borrado masivo desde el navegador |

---

# 3 · Recuento por clasificación

| Clasificación | Nº | Capacidades |
|---|---:|---|
| `KEEP_V2` | **6** | C-02 · C-11 · C-19 · C-20 · C-21 · C-24 |
| `ADAPT_V2` | **12** | C-03 · C-07 · C-10 · C-15 · C-23 · C-30 · C-33 · C-37 · C-39 · C-41 · C-42 · C-46 |
| `REBUILD_FOR_SUPABASE` | **6** | C-01 · C-08 · C-13 · C-14 · C-16 · C-38 |
| `MERGE_WITH_OTHER_CAPABILITY` | **8** | C-04 · C-05 · C-06 · C-18 · C-25 · C-27 · C-28 · C-34 |
| `DROP_LEGACY` | **6** | C-22 · C-40 · C-47 · C-48 · C-49 · C-50 |
| `OWNER_DECISION` | **12** | C-09 · C-12 · C-17 · C-26 · C-29 · C-31 · C-32 · C-35 · C-36 · C-43 · C-44 · C-45 |
| **Total** | **50** | |

---

# 4 · Lo que el inventario deja claro

1. **El panel V1 no es un panel de moderación**: es un panel de operaciones con acceso a identidad, contenido y audiencia.
2. **La mitad de sus escrituras sensibles pasan por servicios sin rama Supabase** (`adminService`, `opinService`), es decir: no hay camino de migración abierto, hay que construirlo.
3. **Cinco capacidades escriben identidad o roles** (C-16, C-17, C-47, C-48, C-49) y **ninguna tiene hoy una autoridad de servidor que las valide con el modelo que V2 va a adoptar**.
4. **Ocho RPC administrativas ya existen**: hay menos que reconstruir de lo que parece, y menos que conservar de lo que el panel sugiere.
