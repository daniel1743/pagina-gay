# CHACTIVO — Matriz de migración V1 → V2

**Gate:** `CHACTIVO_V1_TO_V2_MIGRATION_RISK_MAP_R1`
**Revisión:** R2 — 2026-10-27, actualizada en `DESIGN_ONLY` con las decisiones del
owner registradas en `CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1.md`
(BAÚL→Personas, publicidad, foro/estados/rondas, notificaciones críticas,
descartes definitivos).
**Modo:** `READ_ONLY / DESIGN_ONLY`
**Documento de contexto:** `CHACTIVO_V1_TO_V2_MIGRATION_RISK_MAP_R1.md`

> Ninguna fila está autorizada. `status = DESIGN_ONLY` significa exactamente eso:
> diseñado, no ejecutado, no aprobado.

**Leyenda de estrategia**

| | Significado |
|---|---|
| `DIRECT_COPY` | misma forma, mismo contenido; la única dependencia es el catálogo |
| `TRANSFORM` | el contenido se conserva, la forma o la clave cambia |
| `REBUILD` | V2 necesita un modelo nuevo; el dato V1 es referencia, no entrada |
| `DEFER` | fuera de P0; se decide más adelante sin bloquear |
| `DO_NOT_MIGRATE` | no debe pasar a V2 |
| `OWNER_DECISION` | no se puede clasificar sin una decisión de producto |

**Columnas de dependencia:** `identity dependency` = necesita el UUID definitivo ·
`storage dependency` = necesita rutas/buckets resueltos.

---

## A. Identidad

| dominio | V1 source | V2 destination | strategy | identity dependency | storage dependency | security risk | owner decision | test required | rollback | status |
|---|---|---|---|---|---|---|---|---|---|---|
| Cuentas Firebase Auth | `chat-gay-3016f` Auth | `auth.users` | `OWNER_DECISION` | **raíz** | no | **Alto** — T1–T5 | M3: ¿se conserva login? recomendación: no | censo de cuentas por estado; 0 sin perfil | el proyecto Firebase queda intacto | DESIGN_ONLY |
| Mapa uid→uuid | `user_migration_map` (001) | *no existe en V2* | `REBUILD` | **raíz** | no | **Crítico** — enumerable por `anon`; UID público en OPIN | M2 | ninguna ruta de cliente devuelve el mapa | conservar 001 sin tocar | DESIGN_ONLY |
| Enlaces de identidad | `auth_identity_links` (remoto, sin definición) | — | `VERIFY` | sí | no | medio — servicio_role only (401 a anon) | M1 | inventario de filas y de quién escribe | ninguno | DESIGN_ONLY |
| Espejo heredado | `public.users` (remoto) | `profiles` | `OWNER_DECISION` | sí | no | **Alto** — `anon` 200 en REST | M1 | comparar con `profiles`; 0 divergencias sin decisión | no tocar | DESIGN_ONLY |
| Rol administrativo | `users.role` (Firestore) | **sin destino en R4** | `OWNER_DECISION` | sí | no | **Alto** — sin rol no hay admin | **M1, bloqueante** | cada admin V1 resoluble en V2 | n/a | DESIGN_ONLY |
| Invitados anónimos | Firebase `sign_in_provider=anonymous`; `profiles.is_guest` | `profiles.is_guest` | `OWNER_DECISION` | sí | no | medio | M2 | invitados V1 o bien declarados o bien descartados | n/a | DESIGN_ONLY |

## B. Perfil y fotos

| dominio | V1 source | V2 destination | strategy | identity dependency | storage dependency | security risk | owner decision | test required | rollback | status |
|---|---|---|---|---|---|---|---|---|---|---|
| Perfiles | `profiles` (001), `profile_private_settings`, `user_preferences` | `profiles` (R4) + `platform_settings` | `TRANSFORM` | **sí** | no | alto — grants 035 con DML de cliente | M4 (duplicados), M11 | 1 perfil por cuenta; `email` sin duplicados sin decisión | no promover; V1 íntegro | DESIGN_ONLY |
| Foto de perfil | `avatar_url` (public URL `avatars`) + Firebase `profile_photos` | `profile_photo_versions` + buckets privados | `TRANSFORM` | **sí** | **sí** | **Alto** — público permanente (S1) | — | cada `ready` con derivado; 0 referencias a bucket público | originales V1 intactos | DESIGN_ONLY |
| Foto de tarjeta / BAÚL | `baul_cards.foto_path/foto2_path`; Firebase `tarjeta_photos` | `card-media` (privado) | `DEFER` | sí | **sí** | medio — público en V1 | M6 | recuento de objetos vs referencias | no borrar origen | DESIGN_ONLY |
| Media de chat | `media_objects` + `chat-public`/`chat-private`; Firebase `chat_media` | `messages.media_*`, `private_messages.media_*` | `TRANSFORM` | sí | **sí** | **Alto** — `bucket_id` check incompatible (S2) | — | mime y bytes dentro de límite R4; 0 rutas huérfanas | no borrar origen | DESIGN_ONLY |
| Media OPIN histórica | `opin_posts.imageUrl` | — | `DO_NOT_MIGRATE` | no | **no** | bajo | — | `imageUrl` vacío en 262/262 (verificado) | n/a | DESIGN_ONLY |

## C. Chat

| dominio | V1 source | V2 destination | strategy | identity dependency | storage dependency | security risk | owner decision | test required | rollback | status |
|---|---|---|---|---|---|---|---|---|---|---|
| Catálogo de salas | `rooms` (001, 10 filas) | `rooms` (R4) | `DIRECT_COPY` | no | no | bajo | **M11** | mismas 10 o catálogo nuevo decidido | re-ejecutar seed | DESIGN_ONLY |
| Mensajes públicos | Firestore `rooms/*/messages`; `messages` (002) | `messages` (R4) | `TRANSFORM` | **sí** | sí | medio | — | autor resoluble; 0 duplicados `client_id` | corpus Firestore intacto | DESIGN_ONLY |
| Reacciones | `message_reactions` (002); `reactions` Firestore | **sin destino en R4** | `DEFER` | sí | no | bajo | — | decidir si entran o se pierden | n/a | DESIGN_ONLY |
| Conversaciones privadas | Firestore `private_chats`; `conversations`+`conversation_members` (002) | `conversations`, `conversation_members` (R4) | `REBUILD` | **sí** | no | alto — `direct_key` y pareja única | — | una conversación por pareja; membresía coherente | corpus Firestore intacto | DESIGN_ONLY |
| Mensajes privados | Firestore `private_chats/*/messages`; `private_messages` (002) | `private_messages` (R4) | `TRANSFORM` | **sí** | sí | **Alto** | — | autor correcto; `deleted_at` respetado | corpus intacto | DESIGN_ONLY |
| Solicitudes de privado | `private_requests` (002) | `private_requests` (diseño Gate 12, no en R4) | `TRANSFORM` | sí | no | medio | **M-expiración (D2)** | caducidad aplicada | tabla nueva | DESIGN_ONLY |
| Receipts | `message_receipts`, `private_message_receipts` (002/006) | **sin sustrato en R4** | `DEFER` | sí | no | bajo | **M8** | contrato o retirada de la promesa | n/a | DESIGN_ONLY |
| No leídos | Firestore `private_inbox.unreadCount` | **sin sustrato en R4** | `REBUILD` | sí | no | medio | **M8** | ningún contador escrito por cliente | n/a | DESIGN_ONLY |
| Presencia / typing | `room_presence`, `private_typing`; Firestore `roomPresence`, `typing` | **sin sustrato en R4** | `REBUILD` | sí | no | **Alto** — cliente escribía presencia | **M8** | presencia sólo con autoridad de servidor | n/a | DESIGN_ONLY |
| Estados de sala (24 h) | `room_states`, `room_state_reactions` (012) + Firestore `rooms/*/states` | **sin sustrato en R4** | `DEFER` | sí | no | bajo | **R3 `RECOVER_CANDIDATE`** — no en P0 | no se implementa todavía | n/a | DESIGN_ONLY |
| Retención | `enforceRoomRetentionScheduled` (60 min) | **sin equivalente** | `OWNER_DECISION` | no | sí | medio | **M9** | política escrita + prueba de barrido | el job sigue en V1 | DESIGN_ONLY |

## D. Social y seguridad interpersonal

| dominio | V1 source | V2 destination | strategy | identity dependency | storage dependency | security risk | owner decision | test required | rollback | status |
|---|---|---|---|---|---|---|---|---|---|---|
| Bloqueos | Firestore `blocks/*/blockedUsers`; `blocks` (002) | `blocks` (diseño Gate 12) | `TRANSFORM` | **sí** | no | **Crítico** — una pérdida expone a una persona | — | cada bloqueo V1 con par en V2; `is_blocked_between` con servidor | origen Firestore intacto | DESIGN_ONLY |
| Reportes | `reports` (002) + Firestore | **sin sustrato en R4** | `DEFER` | sí | no | medio — evidencia de abuso | — | historial conservado como evidencia | n/a | DESIGN_ONLY |
| Sanciones / moderación | `moderation_actions`, `sanctions`, `userModerationState` | **sin sustrato en R4** | `DEFER` | sí | no | medio | — | cadena de custodia conservada | n/a | DESIGN_ONLY |
| Contactos / favoritos | `contacts`, `saved_profiles`, `profile_private_contacts` (003/008) | **sin sustrato en R4** | `OWNER_DECISION` | sí | no | **Alto** — consentimiento | **M10** | cada contacto con consentimiento registrado | n/a | DESIGN_ONLY |
| Contact safety | `contact_safety_profiles`, `contact_safety_events`, `private_contact_shares` (023) | **sin sustrato en R4** | `OWNER_DECISION` | sí | no | **Alto** — es la base de confianza | **M10** | 0 contactos compartidos sin registro | n/a | DESIGN_ONLY |

## E. Contenido público

| dominio | V1 source | V2 destination | strategy | identity dependency | storage dependency | security risk | owner decision | test required | rollback | status |
|---|---|---|---|---|---|---|---|---|---|---|
| OPIN posts | Firestore `opin_posts` (262 verificados) | `opin_posts` (R4) | `TRANSFORM` | **sí** | no | **Alto** — 21 docs con patrón de teléfono | **M5** (`expiresAt`) | 262 importados; 0 PII; `expiresAt` tratado | volcados originales intactos | DESIGN_ONLY |
| OPIN comentarios | Firestore `opin_comments` (455 verificados) | `opin_comments` (**no existe en R4**) | `DEFER` | sí | no | **Alto** — 3 teléfonos reales identificados | **M5** | redacción previa; 455 o decisión contraria | volcados intactos | DESIGN_ONLY |
| OPIN acciones | Firestore `opin_actions` | — | `DO_NOT_MIGRATE` | — | no | bajo | — | pérdida documentada | n/a | DESIGN_ONLY |
| OPIN likes/reacciones/saves/follows | `opin_likes`, `opin_reactions`, `opin_saves`, `opin_follows` | mismas (V1) — **no en R4** | `DEFER` | sí | no | medio — 40 UIDs públicos | — | decidir degradar a contador | n/a | DESIGN_ONLY |
| **Personas** — intención | `baul_cards` (`intent_type`, `intent_text`, `comuna`, `foto_url`, `card_visible`, `intent_expires_at`) | **Personas** (sin nombre «BAÚL») | `TRANSFORM` | sí | sí | medio — `insert/update` de cliente en V1 | **R1: BAÚL→Personas** · O7 `intent_expires_at` | intención y visibilidad migradas; edad no | tabla nueva | DESIGN_ONLY |
| **Personas** — interés | `baul_likes`, `baul_matches` | **Personas** | `OWNER_DECISION` | sí | no | medio — relación entre terceros | **O9**: ¿alimentan Personas? | interés mutuo coherente en ambos lados | no migrar | DESIGN_ONLY |
| **Personas** — notas | `baul_notes` (texto ≤500 entre dos) | ¿`private_messages`? | `OWNER_DECISION` | sí | no | **alto** — texto privado | **O8**: ¿mensajería o descarte? | cada nota con sus dos partes | no migrar | DESIGN_ONLY |
| **Personas** — rastro | `baul_visits`, `baul_impressions`, `baul_footprints` | — | `DO_NOT_MIGRATE` | sí | no | **alto** — vigilancia de terceros | **R1 (descartado)** | n/a | n/a | DESIGN_ONLY |
| Foro anónimo de apoyo | `forum_threads`, `forum_replies`, `forum_votes` (022) + Firestore | — | `DEFER` | sí | no | bajo | **R4 `RECOVER_LATER`** | n/a | n/a | DESIGN_ONLY |
| Rondas temáticas / eventos | `events`, `event_attendees` (014) + `src/config/scheduledEvents.js` + Firestore | — | `DEFER` | sí | no | medio — listas públicas de personas | **R5 `DEFER`** | n/a | n/a | DESIGN_ONLY |
| Salud mental / foro psicológico | sin implementación propia | — | `DEFER` | no | no | bajo | **R6 `DEFER_INDEFINITE`** | n/a | n/a | DESIGN_ONLY |
| Recompensas / badges | `user_rewards`, `esencias` (016/021/024) | — | `DEFER` | sí | no | bajo | — | n/a | n/a | DESIGN_ONLY |
| «Verificación» por participación | `user_verification` (015) + `set_my_verification(boolean)` auto-ejecutable | — | `DO_NOT_MIGRATE` | sí | no | **alto** — auto-concedida con 30 días de racha | **R9 (D-MIG-09)** | n/a | n/a | DESIGN_ONLY |
| Publicidad legacy | `featured_ads` (025) + Firestore + `AdminFeaturedAdsPanel` | — | `OWNER_DECISION` | sí | **sí** (`media_url`) | medio — lectura pública; media en bucket al apagar | **R2 `ADVERTISING_LEGACY`** · O10 histórico | inventario de anuncios activos y su media | n/a | DESIGN_ONLY |
| Personas destacadas | Firestore `featured_participants` | — | `OWNER_DECISION` | sí | no | medio — lista de personas sin login | **O12: no es publicidad** | n/a | n/a | DESIGN_ONLY |

## F. Operación

| dominio | V1 source | V2 destination | strategy | identity dependency | storage dependency | security risk | owner decision | test required | rollback | status |
|---|---|---|---|---|---|---|---|---|---|---|
| Notificaciones | `notifications` (002/011) + Firestore `fcmTokens` + `systemNotifications` | **sin sustrato en R4** | `TRANSFORM` | sí | no | medio — tokens de proveedor no portables | **R7 `PRODUCT_CRITICAL`** · O11 | historial importado sin `actor_id` huérfano; **tokens no copiados**; un emisor por tipo | no migrar | DESIGN_ONLY |
| Tickets | `tickets`, `ticket_messages`, `ticket_logs` (018) | — | `DEFER` | sí | no | medio — `checkUserRole` sólo-Firebase (C-04) | — | n/a | n/a | DESIGN_ONLY |
| Límites de producto | `daily_user_limits` + `increment_my_daily_limit` (020) | **sin sustrato en R4** | `DEFER` | sí | no | medio — anti-abuso | **M8** | límite por servidor, no por cliente | n/a | DESIGN_ONLY |
| Archivo / historial | `enforceRoomRetention*`, `generateAdminRoomHistoryReport` | `canReadArchive` (**concepto indefinido**) | `OWNER_DECISION` | sí | no | **Alto** — contenido íntimo | **M7 (D8)** | definición escrita antes de implementar | n/a | DESIGN_ONLY |
| Analítica | `analytics_events`, `analytics_stats`, `audit_events` | — | `DO_NOT_MIGRATE` | — | no | medio — métricas por usuario | — | n/a | n/a | DESIGN_ONLY |
| Cuentas huérfanas / duplicadas | `users`, `profiles` | `profiles` | `OWNER_DECISION` | sí | no | **Alto** — pre-hijack (T2) | **M4** | 0 sin decisión | n/a | DESIGN_ONLY |
| Tabla remota desconocida | `tarot_cards` (remoto) | — | `VERIFY` | no | no | bajo | — | origen identificado o congelada | no tocar | DESIGN_ONLY |

---

## G. Descartado definitivamente (`DO_NOT_RECOVER`)

Decisión del owner registrada en `D-MIG-09`. No se recupera ni se migra; se
conserva únicamente como referencia de por qué no existe en V2.

| dominio | V1 source | V2 destination | strategy | identity dependency | storage dependency | security risk | owner decision | test required | rollback | status |
|---|---|---|---|---|---|---|---|---|---|---|
| GPS / distancia exacta | `discoverable_user_locations`, `updateTarjetaPresence`, `comuna` | — | `DO_NOT_MIGRATE` | — | no | **alto** — localización de terceros | R9 | n/a | n/a | DESIGN_ONLY |
| Bots / Companion AI | `CompanionWidget.jsx`, `botCoordinator.js.backup` | — | `DO_NOT_MIGRATE` | — | no | medio — simula personas | R9 | n/a | n/a | DESIGN_ONLY |
| Gaming / videochat | `/gaming`, `/chat/gaming` → redirect; `/video-chat-gay` es landing SEO | — | `DO_NOT_MIGRATE` | — | no | bajo | R9 | n/a | n/a | DESIGN_ONLY |
| Backups y restos | `*.BACKUP.js`, `*.OPTIMIZADO.js`, `firestore.rules.bak`, `a52_restore.sql`, `dist/` | — | `DO_NOT_MIGRATE` | — | no | **alto** — `a52_restore.sql` re-concede DML a `anon` | R9 | n/a | n/a | DESIGN_ONLY |

**Nota:** «chat viejo» no se lista aquí porque el **código** se descarta pero el
**corpus** sigue sujeto a la fase 6 (decisión pendiente, no descarte).

---

## H. Resumen

| Estrategia | Filas |
|---|---|
| `DIRECT_COPY` | 1 |
| `TRANSFORM` | 10 |
| `REBUILD` | 4 |
| `DEFER` | 14 |
| `DO_NOT_MIGRATE` | 9 |
| `OWNER_DECISION` | 13 |
| `VERIFY` | 2 |
| **Total** | **53** |

**Cambios de la revisión R2** (decisiones del owner, sin ejecución):

| De | A | Motivo |
|---|---|---|
| BAÚL `DEFER` (1 fila) | Personas: `TRANSFORM` ×1, `OWNER_DECISION` ×2, `DO_NOT_MIGRATE` ×1 | R1: BAÚL no vuelve como producto; sólo fuente histórica |
| Foro `DO_NOT_MIGRATE` | `DEFER` (`RECOVER_LATER`) | R4 |
| Eventos `DO_NOT_MIGRATE` | `DEFER` + fila de salud mental `DEFER_INDEFINITE` | R5, R6 |
| Estados de sala `DO_NOT_MIGRATE` | `DEFER` (`RECOVER_CANDIDATE`) | R3 |
| Notificaciones `DEFER` | `TRANSFORM` (`PRODUCT_CRITICAL`) | R7 |
| `user_verification` dentro de `DEFER` | fila propia `DO_NOT_MIGRATE` | R9 |
| Anuncios `DO_NOT_MIGRATE` | `OWNER_DECISION` (`ADVERTISING_LEGACY`) + fila `featured_participants` | R2 |
| — | 4 filas nuevas `DO_NOT_RECOVER` | R9 |

**Filas con bloqueo duro del owner (abiertas):** rol administrativo (O1), mapa de
identidad (O2, O3), duplicados (O4, O5), `expiresAt` de OPIN (O6), Personas —
caducidad, notas e interés (O7, O8, O9), histórico de anuncios (O10),
notificaciones (O11), `featured_participants` (O12); más las heredadas del mapa de
riesgo: `canReadArchive`, presencia/unread/receipts/rates, retención de mensajes,
contactos y catálogo de salas.

**Resueltas por el owner (R1–R9):** BAÚL→Personas · canales destacados =
publicidad · estados 24 h `RECOVER_CANDIDATE` · foro `RECOVER_LATER` · rondas
`DEFER` · salud mental `DEFER_INDEFINITE` · notificaciones `PRODUCT_CRITICAL` ·
verificación por participación `DO_NOT_RECOVER`.

**Status global:** todas `DESIGN_ONLY`. Ninguna ejecutada, ninguna autorizada.

```
CHACTIVO_V1_TO_V2_MIGRATION_RISK_MAP_READY
```
