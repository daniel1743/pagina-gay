# CHACTIVO V2 — Architecture Freeze and Lovable Readiness V2

Owner: Daniel. Encargo `CHACTIVO-V2-ARCHITECTURE-FREEZE-CONTRACT-READINESS-V2` 2.0. Fase `V2-AF1`, `AUDIT_DESIGN_FREEZE_ONLY`. Fecha: 20-10-2026, America/Santiago. Versión documental del contrato destino: **2.0.0-design**. Un solo entregable. Ningún endpoint o campo propuesto en este documento se declara implementado por aparecer aquí.

## 1. Executive verdict

**Se congela el contrato de producto de OPIN histórico interactivo. Recuperar la identidad de sus autores deja de ser un requisito del MVP.** Las publicaciones y los comentarios históricos elegibles se conservan en los objetos canónicos de OPIN, con atribución inmutable y sin crear cuentas o perfiles ficticios. Los miembros actuales de Supabase pueden comentarlos, responder, reaccionar y guardarlos según autorización del servidor. Un autor histórico sin cuenta vinculada no ofrece perfil, solicitud privada ni chat.

La dirección continúa siendo frontend V2 nuevo a partir de Magic, Supabase exclusivo en operación normal y V1 separada durante la transición. Marca Chactivo y dominio chactivo.com, sin cambio de nombre. No hay que terminar la migración del frontend V1 para construir V2.

**La arquitectura de producto queda definida; la preparación funcional completa del backend permanece parcial.** Esta fase fija modelos, invariantes, interfaces cliente y criterios de aceptación. No puede certificar el catálogo SQL completo que todavía no está disponible, la aplicación de B01 ni un pipeline de fotos no desplegado. El borrador de entrega de la sección 18 es revisable por Daniel, pero no autoriza conectar todas las funciones ni enviarlo automáticamente a Lovable.

| Veredicto solicitado | Resultado de esta entrega | Significado exacto |
| --- | --- | --- |
| `HISTORICAL_OPIN_CONTRACT_FROZEN` | **EMITIDO** | Producto, atribución, interacción, importación y DTO definidos; implementación pendiente. |
| `CHACTIVO_V2_ARCHITECTURE_FREEZE_PASS` | **NO EMITIDO globalmente** | Falta contrastar el diseño físico con el catálogo SQL completo y cerrar las verificaciones de seguridad/foto. |
| `V2_BACKEND_CONTRACTS_READY` | **NO EMITIDO** | Interfaces especificadas, pero no todas reconciliadas, disponibles o certificadas contra el remoto. |
| `LOVABLE_HANDOFF_READY_FOR_OWNER_REVIEW` | **NO EMITIDO para la entrega funcional completa** | Daniel sí puede revisar el borrador autosuficiente de la sección 18; sus gates funcionales siguen abiertos. |
| `V2_AF1_PARTIAL_SUPABASE_CATALOG` | **EMITIDO** | Falta catálogo SQL integral. |
| `V2_AF1_PARTIAL_SECURITY_CONTRACT` | **EMITIDO** | Invariantes fijadas; falta reconciliación física y prueba de permisos. |
| `V2_AF1_PARTIAL_PHOTO_CONTRACT` | **EMITIDO** | Acceso y ciclo definidos; falta pipeline, calibración final y pruebas de revocación. |

Estado adicional del artefacto documental: `LOVABLE_HANDOFF_DRAFT_READY_FOR_OWNER_REVIEW`. Distingue un borrador revisable de la entrega funcional completa solicitada; no lo envía ni autoriza su implementación.

No se sostiene el antiguo bloqueo `CHACTIVO_V2_AUDIT_BLOCKED_OPIN_MAPPING_UNRESOLVED`: pasa a **NOT_BLOCKING_MVP**. Los 264 posts antes sin mapping ya no exigen una cuenta Supabase para importarse como históricos. Sí requieren representación de autor histórico, procedencia, moderación e importación íntegra. El mapping de actores de reacciones antiguas tampoco se resuelve inventando usuarios.

## 2. Owner decisions incorporated

| Decisión del owner | Traducción al contrato |
| --- | --- |
| V2 limpia basada en Magic/CHAT2 | Aplicación nueva y aislada. Reusar diseño y semántica probada, sin importar el grafo mixto V1. |
| Supabase Auth/Database/Storage/Realtime únicos | Sin Firebase SDK, fallback o dual write permanente en V2. Firebase sólo en herramienta temporal de migración. |
| Login obligatorio, sin guests ni miembros anónimos | Pantallas y acceso a datos de negocio exigen miembro elegible; no basta bloquear React. |
| Foto obligatoria, sin omitir ni avatar vacío de cumplimiento | Finalización controlada por servidor y foto procesada vigente. El placeholder neutro de autor histórico no representa una cuenta nueva. |
| Foto normal desenfocada, original privado | Derivado generado por servidor y permiso de original por viewer/versión. |
| OPIN histórico con valor independiente del reclaim | Lectura e interacción actual sin recuperar a su autor. Nombre histórico permitido; perfil/contacto ausentes sin vínculo verificado. |
| Histórico no equivale a autor borrado, fake, anónimo o sancionado | Mostrar «Publicación histórica»; no inferir biografía ni estado de cuenta. |
| OPIN nuevo con autor Supabase real | Perfil y contacto según políticas, solicitudes y consentimiento. |
| 8 seeds fuera de actividad histórica genuina | Cuarentena por defecto. Un contador histórico público no los incluye. |
| 241 expirados pueden conservarse | Archivo histórico con discusión habilitable; sin reactivar intención o presencia original. |
| 18 comentarios huérfanos | Conservar fuera del feed hasta recuperar un padre real elegible. |
| Reclaim futuro opcional | Punto de extensión auditado; no es una fase obligatoria antes de beta. |
| MVP acotado | Ahora, OPIN, Chat, Personas, Perfil, onboarding/foto/reveal, notificaciones, privacidad requerida y seguridad básica. |
| Fuera inicialmente | Verificación paga/selfie/documento, forum, eventos, rewards, gaming y featured ads. Push externo, álbum social y funciones adicionales no se prometen por aparecer en Magic. |
| Cero mutaciones | Sólo este MD y evidencia temporal de lectura; sin editar V1, SQL, configuración o contratos 1.0.0 existentes. |

Precedencia: pedido AF1 2.0 → observación nueva para lo observado → cierres CH-01 recientes → código actual → auditoría unificada previa → documentos CHAT2 y auditorías antiguas. Este documento cambia la interpretación de autoría histórica y acota el inventario legacy exigido. No vuelve a exigir reskin dentro de V1, ni declara Step2 pendiente.

La documentación 1.0.0 de CHAT2 sigue describiendo su kit existente; no se reescribe ni se usa como contrato V2 ya actualizado. El nombre 2.0.0-design expresa una nueva especificación documental, sin cambiar exports o paquetes.

## 3. Complete Supabase catalog

### Evidencia disponible y alcance real

Proyecto conservado: `uvggszuvxdrdbaaedqyr`. Nueva lectura de esta fase: **2026-10-20T20:13:41.757499+00:00**, 17:13:41 Chile. Dos GET: OpenAPI y listado de buckets, ambos 200. Definitions y paths coinciden con la captura de 19:29:50 UTC de la auditoría anterior. **No se recapturaron conteos, Auth ni OPIN en esta fase**: esas cifras conservan su fecha anterior y no son un snapshot consistente nuevo.

El entorno no expone herramientas Supabase/SQL dedicadas ni PAT, contraseña de base o DATABASE_URL configurados para este destino. `service_role` en PostgREST permite las lecturas realizadas; no habilita DDL ni acceso universal a catálogos SQL. No se extrajo el token del Credential Manager, se probó otra contraseña ni se ejecutó el packet B01. Un catálogo completo **no se obtuvo**; su ausencia de visibilidad no prueba ausencia de objetos.

| Dimensión requerida | Evidencia | Estado |
| --- | --- | --- |
| Tablas/columnas expuestas | OpenAPI nueva: 30 tablas, tipos/defaults/referencias declaradas | OBSERVADO, acotado a API |
| Tablas/esquemas privados y vistas | OpenAPI no cubre inventario SQL integral | NO VERIFICADO |
| Nulabilidad SQL, FK y todos los constraints | OpenAPI parcial + 3 FK del catálogo CH-01 | PARCIAL |
| Índices | 10 del conjunto CH-01 | PARCIAL |
| Funciones/RPC | 9 nombres API nuevos; 8 firmas presentes de 9 consultadas en catálogo anterior | PARCIAL; son universos diferentes |
| SECURITY DEFINER/INVOKER, owner, search_path, ACL | Catálogo `_post_close2.json` de 17:11:36 UTC | PARCIAL, heredado |
| RLS/policies | 8 tablas/21 policies CH-01; falta resto y Storage | PARCIAL |
| Grants efectivos, por columna y por defecto | 4 tablas CH-01, no todo el modelo | PARCIAL |
| Triggers | 1 de protección de perfiles capturado | PARCIAL |
| Realtime | 6 tablas en evidencia CH-01 | PARCIAL; autorización runtime no certificada |
| Buckets | `user-media`, privado, sin límite MIME/tamaño declarado | OBSERVADO nuevo |
| Storage policies y objetos referenciados | No catálogo completo ni listado de objetos | NO VERIFICADO |

Conteos heredados de 19:29:50 UTC: profiles=4, rooms=10, auth_identity_links=2; otras 27 tablas expuestas=0. Auth=4, dos email y dos anónimos; public.users=0. No eliminar ni convertir cuentas por este informe. Éxito de GET con service_role **no prueba RLS de un miembro**.

Los nueve endpoints RPC expuestos son `get_or_create_direct_conversation`, `is_conversation_member`, `mark_private_conversation_read`, `mark_private_message_receipts`, `record_opin_profile_click`, `record_opin_view`, `respond_private_request`, `send_private_message`, `send_private_request`. No se invocaron aquí. No hay endpoints de foto/reveal/onboarding acreditados por esta lista.

### Inventario de columnas efectivamente expuestas

La lista siguiente se deriva de la OpenAPI nueva. `required` significa required declarado en esa especificación; no sustituye nulabilidad, CHECK, índices parciales o triggers reales. La elección del campo canónico V2 está en la sección 12. No adoptar todos los campos de esta lista como patch permitido.

#### audit_events

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | bigint | sí | — | — |
| `actor_id` | uuid | no | — | — |
| `event_name` | text | sí | — | — |
| `resource_type` | text | no | — | — |
| `resource_id` | uuid | no | — | — |
| `metadata` | jsonb | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### auth_identity_links

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `supabase_user_id` | uuid | sí | — | — |
| `firebase_uid` | text | sí | — | — |
| `email_normalized` | text | sí | — | — |
| `mapping_type` | text | sí | — | — |
| `created_at` | timestamp with time zone | sí | "now()" | — |
| `updated_at` | timestamp with time zone | sí | "now()" | — |

#### blocks

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `blocker_id` | uuid | sí | — | — |
| `blocked_id` | uuid | sí | — | — |
| `reason` | text | no | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### conversation_members

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `conversation_id` | uuid | sí | — | conversations.id |
| `user_id` | uuid | sí | — | — |
| `member_role` | text | sí | "member" | — |
| `joined_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `last_read_at` | timestamp with time zone | no | — | — |
| `left_at` | timestamp with time zone | no | — | — |
| `muted` | boolean | sí | false | — |

#### conversations

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `conversation_type` | text | sí | "private" | — |
| `created_by` | uuid | sí | — | — |
| `title` | text | no | — | — |
| `is_active` | boolean | sí | true | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `kind` | text | sí | "direct" | — |
| `direct_key` | text | no | — | — |
| `last_message_id` | uuid | no | — | — |
| `last_message_at` | timestamp with time zone | no | — | — |
| `last_message_preview` | text | no | — | — |
| `last_message_type` | text | no | — | — |
| `last_message_sender_id` | uuid | no | — | profiles.id |

#### media_objects

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `owner_id` | uuid | sí | — | — |
| `bucket_id` | text | sí | "user-media" | — |
| `object_path` | text | sí | — | — |
| `media_type` | text | sí | — | — |
| `mime_type` | text | no | — | — |
| `byte_size` | bigint | no | — | — |
| `visibility` | text | sí | "private" | — |
| `moderation_status` | text | sí | "pending" | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### message_reactions

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `message_id` | uuid | sí | — | messages.id |
| `user_id` | uuid | sí | — | — |
| `reaction` | text | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### message_receipts

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `message_id` | uuid | sí | — | messages.id |
| `user_id` | uuid | sí | — | — |
| `delivered_at` | timestamp with time zone | no | — | — |
| `read_at` | timestamp with time zone | no | — | — |

#### messages

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `room_id` | text | sí | — | rooms.id |
| `user_id` | uuid | no | — | users.id |
| `username` | text | sí | — | — |
| `content` | text | sí | — | — |
| `type` | text | no | "text" | — |
| `timestamp` | timestamp with time zone | no | "now()" | — |
| `_unauthenticated` | boolean | no | false | — |
| `sender_uid` | text | no | — | — |
| `author_id` | uuid | no | — | profiles.id |
| `client_id` | text | no | — | — |
| `username_snapshot` | text | no | "" | — |
| `avatar_url_snapshot` | text | no | — | — |
| `city_snapshot` | text | no | — | — |
| `message_type` | text | no | "text" | — |
| `media` | jsonb | no | — | — |
| `reply_to_id` | uuid | no | — | — |
| `status` | text | no | "sent" | — |
| `is_guest` | boolean | no | false | — |
| `created_at` | timestamp with time zone | no | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | no | "timezone('utc'::text, now())" | — |
| `deleted_at` | timestamp with time zone | no | — | — |
| `edited_at` | timestamp with time zone | no | — | — |
| `media_path` | text | no | — | — |
| `media_bucket` | text | no | — | — |
| `media_mime` | text | no | — | — |
| `media_size` | integer | no | — | — |

#### moderation_actions

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `moderator_id` | uuid | no | — | — |
| `target_user_id` | uuid | no | — | — |
| `target_message_id` | uuid | no | — | messages.id |
| `target_private_message_id` | uuid | no | — | private_messages.id |
| `target_opin_post_id` | uuid | no | — | opin_posts.id |
| `target_opin_comment_id` | uuid | no | — | opin_comments.id |
| `action_type` | text | sí | — | — |
| `reason` | text | no | — | — |
| `metadata` | jsonb | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### notifications

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `user_id` | uuid | no | — | users.id |
| `title` | text | sí | — | — |
| `message` | text | sí | — | — |
| `type` | text | no | "info" | — |
| `read` | boolean | no | false | — |
| `created_at` | timestamp with time zone | no | "now()" | — |
| `actor_id` | uuid | no | — | — |
| `notification_type` | text | no | "system" | — |
| `body` | text | no | "" | — |
| `resource_type` | text | no | — | — |
| `resource_id` | uuid | no | — | — |
| `is_read` | boolean | no | false | — |

#### opin_actions

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `user_id` | uuid | sí | — | — |
| `post_id` | uuid | no | — | opin_posts.id |
| `action_type` | text | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### opin_comments

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `post_id` | uuid | sí | — | opin_posts.id |
| `author_id` | uuid | sí | — | — |
| `username_snapshot` | text | sí | — | — |
| `avatar_url_snapshot` | text | no | — | — |
| `body` | text | sí | — | — |
| `status` | text | sí | "visible" | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### opin_follows

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `post_id` | uuid | sí | — | opin_posts.id |
| `follower_id` | uuid | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### opin_likes

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `post_id` | uuid | sí | — | opin_posts.id |
| `user_id` | uuid | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### opin_posts

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `author_id` | uuid | sí | — | — |
| `username_snapshot` | text | sí | — | — |
| `avatar_url_snapshot` | text | no | — | — |
| `title` | text | sí | "" | — |
| `body` | text | sí | — | — |
| `color` | text | sí | "coral" | — |
| `intention` | text | sí | "buscando" | — |
| `city` | text | no | — | — |
| `availability` | text | no | — | — |
| `is_active` | boolean | sí | true | — |
| `is_stable` | boolean | sí | false | — |
| `is_seeded` | boolean | sí | false | — |
| `is_guest` | boolean | sí | false | — |
| `expires_at` | timestamp with time zone | no | — | — |
| `last_interaction_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `last_comment_at` | timestamp with time zone | no | — | — |
| `view_count` | integer | sí | 0 | — |
| `profile_click_count` | integer | sí | 0 | — |
| `like_count` | integer | sí | 0 | — |
| `comment_count` | integer | sí | 0 | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `content` | text | no | — | — |
| `status` | text | sí | "buscando" | — |
| `type` | text | sí | "crush" | — |
| `intent_type` | text | no | — | — |
| `intent_expires_at` | timestamp with time zone | no | — | — |
| `contact_method` | text | sí | "chactivo" | — |
| `contact_value` | text | no | — | — |
| `image_url` | text | no | — | — |
| `reaction_counts` | jsonb | sí | — | — |
| `deleted_at` | timestamp with time zone | no | — | — |

#### opin_reactions

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `post_id` | uuid | sí | — | opin_posts.id |
| `user_id` | uuid | sí | — | — |
| `reaction` | text | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### opin_saves

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `post_id` | uuid | sí | — | opin_posts.id |
| `user_id` | uuid | sí | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### private_message_receipts

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `private_message_id` | uuid | sí | — | private_messages.id |
| `user_id` | uuid | sí | — | profiles.id |
| `delivered_at` | timestamp with time zone | no | — | — |
| `read_at` | timestamp with time zone | no | — | — |

#### private_messages

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `conversation_id` | uuid | sí | — | conversations.id |
| `author_id` | uuid | sí | — | — |
| `content` | text | sí | — | — |
| `message_type` | text | sí | "text" | — |
| `media` | jsonb | sí | — | — |
| `status` | text | sí | "sent" | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `sender_id` | uuid | sí | — | profiles.id |
| `client_id` | text | no | — | — |
| `reply_to` | jsonb | no | — | — |
| `deleted_at` | timestamp with time zone | no | — | — |
| `edited_at` | timestamp with time zone | no | — | — |
| `media_path` | text | no | — | — |
| `media_bucket` | text | no | — | — |
| `media_mime` | text | no | — | — |
| `media_size` | integer | no | — | — |

#### private_requests

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `from_user_id` | uuid | sí | — | — |
| `to_user_id` | uuid | sí | — | — |
| `source_type` | text | sí | "profile" | — |
| `source_id` | uuid | no | — | — |
| `status` | text | sí | "pending" | — |
| `message` | text | no | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `conversation_id` | uuid | no | — | conversations.id |

#### profile_private_settings

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `user_id` | uuid | sí | — | — |
| `birth_year` | integer | no | — | — |
| `age_gate_accepted` | boolean | sí | false | — |
| `age_gate_accepted_at` | timestamp with time zone | no | — | — |
| `community_policy_accepted` | boolean | sí | false | — |
| `community_policy_version` | text | no | — | — |
| `email_notifications` | boolean | sí | true | — |
| `push_notifications` | boolean | sí | false | — |
| `location_enabled` | boolean | sí | false | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### profiles

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | — | — |
| `username` | text | sí | — | — |
| `display_name` | text | no | — | — |
| `avatar_url` | text | no | — | — |
| `pronouns` | text | no | — | — |
| `age_range` | text | no | — | — |
| `profile_role` | text | no | — | — |
| `city` | text | no | — | — |
| `comuna` | text | no | — | — |
| `intention` | text | no | — | — |
| `availability` | text | no | — | — |
| `bio` | text | no | — | — |
| `interests` | string[] | sí | — | — |
| `is_guest` | boolean | sí | false | — |
| `verified_state` | text | sí | "none" | — |
| `is_active` | boolean | sí | true | — |
| `last_seen_at` | timestamp with time zone | no | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `is_premium` | boolean | sí | false | — |
| `verified` | boolean | sí | false | — |
| `role` | text | sí | "user" | — |
| `profile_visible` | boolean | sí | true | — |

#### reports

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `reporter_id` | uuid | sí | — | — |
| `target_user_id` | uuid | no | — | — |
| `target_message_id` | uuid | no | — | messages.id |
| `target_private_message_id` | uuid | no | — | private_messages.id |
| `target_opin_post_id` | uuid | no | — | opin_posts.id |
| `target_opin_comment_id` | uuid | no | — | opin_comments.id |
| `category` | text | sí | — | — |
| `details` | text | no | — | — |
| `status` | text | sí | "open" | — |
| `moderator_notes` | text | no | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### room_presence

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `room_id` | text | sí | — | rooms.id |
| `user_id` | uuid | sí | — | — |
| `is_online` | boolean | sí | true | — |
| `connection_status` | text | sí | "connected" | — |
| `available_for_chat` | boolean | sí | false | — |
| `available_for_chat_expires_at` | timestamp with time zone | no | — | — |
| `in_private_with` | uuid | no | — | — |
| `comuna` | text | no | — | — |
| `chat_seeking_badge_key` | text | no | — | — |
| `chat_seeking_badge_label` | text | no | — | — |
| `last_seen_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### rooms

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | text | sí | — | — |
| `name` | text | sí | — | — |
| `description` | text | no | — | — |
| `created_at` | timestamp with time zone | no | "now()" | — |
| `slug` | text | no | — | — |
| `category` | text | no | "general" | — |
| `rules` | text | no | — | — |
| `is_active` | boolean | no | true | — |
| `is_indexable` | boolean | no | false | — |
| `updated_at` | timestamp with time zone | no | "timezone('utc'::text, now())" | — |

#### tarot_cards

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `card_key` | text | sí | — | — |
| `slug` | text | sí | — | — |
| `name` | text | sí | — | — |
| `arcana` | text | sí | — | — |
| `number` | integer | no | — | — |
| `suit` | text | no | — | — |
| `rank` | text | no | — | — |
| `summary` | text | sí | — | — |
| `upright_meaning` | text | sí | — | — |
| `reversed_meaning` | text | no | — | — |
| `keywords` | jsonb | sí | — | — |
| `reflection_question` | text | no | — | — |
| `yes_no_tendency` | text | sí | "open" | — |
| `image_key` | text | sí | — | — |
| `display_order` | integer | sí | 0 | — |
| `status` | text | sí | "draft" | — |
| `is_demo` | boolean | sí | false | — |
| `seo_title` | text | no | — | — |
| `seo_description` | text | no | — | — |
| `published_at` | timestamp with time zone | no | — | — |
| `created_at` | timestamp with time zone | sí | "now()" | — |
| `updated_at` | timestamp with time zone | sí | "now()" | — |

#### user_migration_map

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `legacy_provider` | text | sí | "firebase" | — |
| `legacy_uid` | text | sí | — | — |
| `supabase_user_id` | uuid | sí | — | — |
| `migration_status` | text | sí | "pending" | — |
| `source_collection` | text | no | — | — |
| `last_error` | text | no | — | — |
| `imported_at` | timestamp with time zone | no | — | — |
| `verified_at` | timestamp with time zone | no | — | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### user_preferences

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `user_id` | uuid | sí | — | — |
| `theme` | text | sí | "dark" | — |
| `language` | text | sí | "es" | — |
| `hidden_from_discovery` | boolean | sí | false | — |
| `show_online_status` | boolean | sí | true | — |
| `allow_private_requests` | boolean | sí | true | — |
| `created_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |
| `updated_at` | timestamp with time zone | sí | "timezone('utc'::text, now())" | — |

#### users

| Columna | Tipo declarado | Required API | Default declarado | Referencia API |
| --- | --- | --- | --- | --- |
| `id` | uuid | sí | "gen_random_uuid()" | — |
| `email` | text | no | — | — |
| `username` | text | sí | — | — |
| `avatar` | text | no | — | — |
| `role` | text | no | "user" | — |
| `is_premium` | boolean | no | false | — |
| `verified` | boolean | no | false | — |
| `created_at` | timestamp with time zone | no | "now()" | — |
| `updated_at` | timestamp with time zone | no | "now()" | — |


### Evidencia de seguridad que no debe ignorarse

CH-01 Step2 está aplicado y aceptado: `CH01_A52_WINDOW_A_PASS_WITH_VERIFICATION_INCIDENT`. Freeze inactivo y marker ausente en el cierre; C4 corregido, 45 comprobaciones API PASS y delta cero contra post certificado. C1–C3 son deuda del runner. **No repetir Step2, Window A ni rollback para completar V2.**

B01: `CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL`, autorización histórica registrada y válida, packet preparado, sin aplicación. Los hashes locales se contrastaron en esta fase:

- Hotfix: `75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65`.
- Rollback: `A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7`.

La sobrecarga de membresía de dos argumentos permanece documentada como invoker recursivo en el catálogo heredado. El hotfix propone definer acotado, search_path y guard anti-oráculo; no resuelve consentimiento, onboarding ni Storage. La lectura nueva de OpenAPI no recertifica su cuerpo o ACL.

Además, `messages_select_public` y `message_reactions_select_public` del set capturado incluyen anon; contradicen acceso V2 sólo miembros. Hay ACL amplias con TRUNCATE/MAINTAIN y EXECUTE para PUBLIC/anon en funciones. RLS habilitada no basta. Revisar también writes directos, cambios de claves, herencia de roles, vistas que eludan RLS y permisos sobre secuencias.

Las seis tablas publicadas observadas son messages, message_reactions, notifications, private_messages, private_message_receipts y room_presence. Reutilizar su configuración cuando corresponda; probar actor, aislamiento, reconnect y cleanup. No asumir private_typing ni OPIN realtime por imitación del prototipo.

### Cómo cerrar el catálogo sin cambiar datos

Ingeniería debe obtener una captura SQL **sólo lectura**, consistente y fechada, del proyecto exacto. No necesita un inventario de passwords, filas de usuarios o cuerpos de mensajes. La consulta no se ejecutó en esta entrega. Su cobertura debe incluir todos los esquemas de aplicación y dependencias cruzadas hacia auth/storage, además de configuración relevante de estos últimos.

| Fuente PostgreSQL | Campos mínimos a exportar |
| --- | --- |
| pg_namespace, pg_class | esquema, nombre, relkind, owner, relrowsecurity, relforcerowsecurity, reloptions, particiones |
| pg_attribute, pg_attrdef, pg_type/pg_enum | tipo completo, nullable real, default, identity/generated, enums, dropped excluidos |
| pg_constraint | pg_get_constraintdef, validación, FK origen/destino/acciones, PK/unique/CHECK/exclusión |
| pg_index, pg_indexes | definición, unique, valid/ready, predicados y columnas incluidas |
| pg_views y pg_matviews | definición, owner, security_invoker/security_barrier y permisos |
| pg_proc, pg_language | firma exacta, pg_get_functiondef para funciones/procedimientos, resultado, owner, security mode, volatility, proconfig/search_path, ACL; excluir agregados de pg_get_functiondef |
| pg_policy/pg_policies | tabla, comando, roles, permissive/restrictive, USING y WITH CHECK completos |
| pg_trigger | pg_get_triggerdef de triggers no internos y función enlazada |
| pg_class.relacl, pg_proc.proacl, pg_namespace.nspacl | ACL explícita y efectiva; NULL ACL no significa sin privilegios |
| pg_attribute.attacl, pg_default_acl, pg_roles/pg_auth_members | grants por columna, defaults e herencia, sin pg_authid ni hashes de password |
| pg_publication, pg_publication_tables | operaciones publicadas, tablas, filtros/columnas y particiones cuando aplique |
| storage.buckets + policies de storage.objects/buckets | privado/público, límites, ownership y todas las rutas de acceso a originales/derivados |

Usar `pg_get_function_identity_arguments`, `pg_get_functiondef`, `pg_get_constraintdef`, `pg_get_indexdef`, `pg_get_triggerdef`, `pg_get_expr`, `aclexplode` y comprobaciones `has_*_privilege` según la versión real. Son herramientas de catálogo documentadas por [PostgreSQL](https://www.postgresql.org/docs/current/functions-info.html); los catálogos y sus relaciones se describen en [System Catalogs](https://www.postgresql.org/docs/current/catalogs.html). No ejecutar funciones de negocio para «descubrirlas» ni incluir secretos hardcodeados que aparezcan accidentalmente en cuerpos SQL en la entrega a Lovable.

Aceptación del catálogo: identificador de destino confirmado, hora UTC, versión PostgreSQL, listado explícito de esquemas cubiertos/excluidos y motivos, todas las sobrecargas resueltas, acceso efectivo de anon/authenticated/service_role y roles heredados, almacenamiento cubierto, hashes y diff contra CH-01. Un SQL preparado o ejecutado localmente no cierra este gate remoto. Después, reconciliar cada extensión de las secciones 5–13 antes de escoger nombres físicos definitivos.

## 4. Historical OPIN final product contract

**HISTORICAL_OPIN es un objeto de discusión vigente con origen histórico; no representa actividad actual de su autor original.** Su origen no cambia aunque reciba un comentario hoy o su autor reclame la atribución en el futuro.

Baseline heredado, no reexportado aquí: 265 posts, 470 comentarios; 8 posts con isSeeded=true; 18 comentarios sin padre; 241 posts con expiración pasada. No se suman los dumps locales: sus IDs están incluidos en ese universo. No prometer 265 publicaciones visibles: seeds, moderación, integridad y privacidad determinan elegibilidad. Tampoco se puede calcular el número final restando categorías que se solapan.

| Aspecto | Contrato congelado |
| --- | --- |
| Identidad de publicación | UUID canónico estable en opin_posts y clave de procedencia privada única; sin tabla gemela v2_opin. |
| Origen | `origin=historical` inmutable; no se vuelve live por recibir actividad. |
| Autor | Snapshot con nombre si existe, canonicalProfileId nullable; sin fake Auth/profile. |
| Fechas | createdAt original, editedAt original cuando sea fiable, importedAt separado y privado. |
| Estado | Visibilidad/moderación, modo archive/live y apertura de discusión son ejes distintos. |
| Expiración legacy | Conservada en provenance; un expirado elegible puede estar archivado y permitir discusión nueva. |
| Intención/contacto antiguo | Mostrar sólo si es seguro y sin presentarlo como invitación vigente; no reactivar búsqueda/contact_value. |
| Autor sin vínculo | Nombre no clicable; canOpenAuthorProfile/canRequestPrivateChat/canStartPrivateChat=false. |
| Presencia | `presence=not_applicable` para autor no vinculado; nunca online por createdAt, importedAt o comentario reciente. |
| Interacción actual | Comentario, respuesta, like/reacción y guardado autorizados por miembro Supabase actual y estado del objeto. |
| Compartir | Enlace interno al objeto protegido por login y onboarding; sin preview público con datos privados. |
| Moderación | Puede ocultar/retirar o cerrar discusión; histórico no es excepción a seguridad. |
| Orden | Archivo por fecha original; actividad reciente de discusión separada y etiquetada, sin falsificar fecha de publicación. |

La UI puede mostrar «Publicación histórica» y fecha real. No usar «usuario eliminado», «anónimo», «bot» o «cuenta fake» sin evidencia. Un histórico no tiene página de perfil sintética para compensar un enlace faltante.

Los campos `isActive=true` de los 265 registros y `expiresAt` pasado no se copian como permiso de actividad live. La decisión AF1 permite archivo, no resurrección automática de estados retirados o moderados. Las señales de retirada conocidas prevalecen; una evidencia incompleta puede llevar un registro a cuarentena, no a pérdida silenciosa.

## 5. Historical author representation

### Representación escogida para ingeniería

**Extender las tablas canónicas opin_posts y opin_comments con atribución histórica por registro y hacer author_id nullable exclusivamente bajo una condición histórica validada por servidor.** El detalle legacy identificable vive en procedencia/ledger privado. No se necesita otra entidad autenticable ni un perfil navegable para conservar el nombre. Los nombres físicos nuevos siguientes son diseño propuesto, sujetos a colisión/dependencias del catálogo completo; no columnas remotas ya presentes.

| Campo lógico destino | Tipo/regla | Acceso |
| --- | --- | --- |
| origin | historical o live; inmutable tras creación | DTO isHistorical |
| author_id | UUID perfil canónico o NULL sólo si historical | DTO nullable tras autorización |
| attribution_mode | historical_snapshot o canonical; sólo servidor puede cambiar por claim validado | Backend; capabilities derivadas |
| username_snapshot | Texto histórico original permitido; ya existe en ambas tablas | Proyección segura, escapada |
| historical_author_snapshot | Datos de presentación permitidos, versión de snapshot; immutable | Sólo proyección de nombre/foto segura |
| source reference | Referencia a ledger privado con source_system/project/collection/id y legacy_author_id | Nunca DTO público |
| avatar presentation | Media derivada segura o none; no URL original legacy | DTO PhotoPresentation |
| canonical link evidence | Vínculo verificado/auditado y fecha; sin inferirlo por alias | Servidor/importador |

Invariantes a traducir a constraints, grants, triggers y RPC: live exige author_id real; historical sin cuenta exige snapshot/procedencia; actor cliente no puede crear histórico ni escribir origin/snapshot/legacy_author_id/author_id arbitrarios. Un claim no altera original snapshot, procedencia, post ID, fechas o interacciones. La edición ordinaria de un perfil actual no reescribe el pasado. Los identificadores de origen se guardan de forma íntegra en el ámbito privado de migración; no se publican como parámetros de contacto.

`source_record_id` identifica la publicación o comentario; `legacy_author_id` identifica su atribución. No son intercambiables. La misma persona puede tener snapshots distintos en fechas distintas. No agrupar o enlazar autores sólo por nombre/foto/texto.

Si falta nombre, texto neutro «Autor histórico» como descripción del registro, no un nombre de persona inventado. Avatar ausente → representación neutra sin fotografía fixture ni persona generada. La obligación de foto se aplica a miembros nuevos; no obliga a reconstruir retratos de autores antiguos.

Los dos auth_identity_links existentes son referencialmente válidos según la captura anterior, pero no prueban la ceremonia de control de cuenta. Para perfiles/capabilities se exige evidencia de vínculo válida. Importar inicialmente con snapshot sin contacto es una salida correcta incluso si hay un link aún sin certificar.

### Reclaim futuro opcional

El servidor podrá asociar la atribución tras prueba de control real, unicidad bidireccional, revisión de conflictos y auditoría transaccional. Conocer alias, UID o contenido no es prueba. Mantener historical=true, IDs, fechas, snapshot y procedencia; cambiar únicamente el enlace canónico autorizado y recalcular capabilities. No otorgar automáticamente permisos de edición/borrado histórico a quien reclama: esa política de titularidad se debe aprobar al incorporar el futuro reclaim. Este flujo no se incluye en el MVP ni en su ruta crítica.

## 6. Historical OPIN interaction model

| Acción | Actor válido y condición | Persistencia / resultado |
| --- | --- | --- |
| Leer | Miembro elegible, objeto visible y no excluido por política/bloqueo | Proyección autorizada con snapshot; sin UID legacy. |
| Añadir comentario | Miembro actual; discussionState=open | opin_comments con author_id=auth.uid(), origin=live, fecha actual y post histórico real. |
| Responder | Misma condición y comentario padre del mismo post visible para el actor | Nueva respuesta con replyToCommentId; referencia validada por servidor. |
| Like | Miembro actual y canReact | opin_likes, unique post+actor, set deseado e idempotente. |
| Reacción | Miembro actual y catálogo permitido | opin_reactions; set/unset deseado, sin aceptar userId del browser. |
| Favorito/guardar OPIN | Miembro actual y canFavorite | opin_saves por post+actor; privado para su dueño. |
| Compartir enlace interno | Objeto visible y flujo admitido | Ruta protegida, sin rebajar audiencia ni incluir foto original. |
| Abrir perfil/contactar autor histórico | Sólo después de vínculo real verificado y capabilities vigentes | Sin vínculo: no se renderiza el CTA. |
| Reportar | Actor actual, target visible o contexto de denuncia permitido | reports.target_opin_post_id/target_opin_comment_id; un único target tipado. |

**La autoría del comentario se resuelve independientemente de la del post.** En un post histórico de autor no vinculado, el comentario nuevo de un usuario actual sí puede tener perfil y solicitud privada según sus propios permisos. Un comentario antiguo sin vínculo sigue usando snapshot sin contacto. Una cuenta actual puede tener perfil oculto o estar bloqueada; no forzar capabilities true por ser live.

Replies requieren una extensión aún no expuesta: referencia opcional a comentario padre, mismo post y validación contra referencias cruzadas/ciclos. Cliente sólo aporta ID; servidor valida la relación. No convertir comentarios legacy en replies por orden de lectura o por texto citado. El DTO admite replyToCommentId nullable; backend debe definir una referencia estable o tombstone seguro si se retira el padre, sin mostrar su contenido oculto. Presentación puede aplanar visualmente el hilo manteniendo la referencia.

Interacciones históricas: importar como filas de actor canónico sólo si atribución y unicidad son verificables. Las no atribuibles se conservan en evidencia/ledger y, si su integridad permite mostrarlas, en un agregado histórico **separado** del contador de miembros actuales. No inventar UUIDs ni cuentas para cuadrar 77 entries likedBy o 171 entries de arrays de reacciones. No son por sí mismas usuarios únicos ni cifras públicas certificadas. Un evento representado como fila importada se excluye del agregado para evitar doble conteo.

DTO distinguirá currentCount, historicalCount nullable e historicalCountVerified; sin valor verificado, omitir ese número. No afirmar total de personas únicas entre ambos conjuntos sin deduplicación demostrable. Likes y reacciones siguen siendo acciones diferentes. Guardado de OPIN no significa favorito de persona ni follow: opin_follows remoto sigue una publicación.

Retirar un post por moderación deniega nuevas interacciones y proyección del contenido; cerrar discusión deniega comentarios/replies pero no implica borrar el archivo. Permisos de reacción/guardar se devuelven explícitos. Bloqueos entre cuentas actuales se aplican en lecturas y mutaciones según contrato de la sección 12; no se puede «bloquear un UID histórico» que no sea una cuenta real. Sí se puede denunciar el contenido y ocultarlo por moderación.

## 7. OPIN migration ledger/import model

La importación se diseña, **no se ejecuta**. Se reutilizan opin_posts/comments/likes/reactions/saves y las estructuras canónicas pertinentes. Se añade únicamente procedencia/ledger privado donde no exista equivalente tras catálogo; user_migration_map no sustituye ledger de posts y exige actualmente un supabase_user_id, por lo que no representa al autor no reclamado.

| Campo del ledger | Regla |
| --- | --- |
| source_system / source_project | firebase y proyecto exacto chat-gay-3016f; otro origen no se mezcla. |
| source_collection / source_id | Clave natural junto con proyecto/sistema, UNIQUE. No hash del texto como ID. |
| source_hash | SHA-256 de representación canónica versionada del registro, sin secretos; conservar algoritmo/versión. |
| source_updated_at | updateTime original cuando exista; no sustituirlo con hora de export. |
| source_created_at / raw metadata | Fechas, status, expiresAt, seed/moderación y legacy_author_id de origen privados. |
| destination_type / destination_id | Tipo canónico y UUID estable; NULL permitido mientras siga en cuarentena/rechazo. |
| import_state | planned, imported, quarantined, rejected; already_present es resultado de un intento, no borra imported. |
| imported_at / checked_at | Primera importación preservada y última comprobación separadas. |
| quarantine_reason / rejection_reason | Código explícito, sin descarte silencioso. |
| batch_id / rule_version / attempts | Corte, receta de transformación, auditoría y errores sanitizados. |
| recovered_parent / claim reference | Sólo evidencia real; no fabricar relaciones o identidades. |

Diseño de importación: export protegido autorizado de OPIN y evidencia mínima de moderación/retención/media → manifest por IDs/hash/corte → clasificación de seeds/retirados/expirados → atribución snapshot → dry-run sin writes → revisión → import por lotes idempotentes y transacciones acotadas → reconciliación → lectura como miembros reales → delta final. Todos los padres se resuelven antes de insertar sus comentarios elegibles. Las 18 filas huérfanas permanecen recuperables en cuarentena.

La unidad atómica enlaza registro canónico y ledger; un crash no debe dejar dos posts ni un imported sin destino. Reintento de mismo hash = already_present. Nuevo hash = delta revisado con source_updated_at y reglas de conflicto; no sobrescribir comentarios nuevos de V2, moderación o snapshots inmutables. Si cambia un nombre de origen se conserva versión de evidencia y se resuelve el cambio con política explícita, no como claim. Las eliminaciones requieren tombstone/export de retiradas o comparación autorizada; que un ID falte en una lectura parcial no autoriza borrarlo.

Mapping semántico obligatorio: post.text → opin_posts.body; comment.comment → opin_comments.body; postId → UUID padre por ledger; fechas originales → created_at/updated_at según evidencia; body es autoridad V2, content legacy se concilia explícitamente. status/type ausentes no reciben automáticamente los defaults buscando/crush como verdad histórica. Campos no representables quedan raw en provenance, sin taxonomía/comuna inventada. Contactos incrustados y URLs se revisan para privacidad/moderación antes de proyectarlos.

241 expirados: elegibles para archive, nunca convertir intención en live. 8 seeds: cuarentena fuera de actividad genuina; comentarios bajo seed tampoco se publican como hilo genuino independiente. 18 huérfanos: no crear post vacío. imageUrl no vacío=0 en la captura anterior; revisar delta, no asumir 13 imágenes por 13 claves vacías. Tres avatares relativos requieren procedencia/asset seguro; nunca exponer original legacy por comodidad.

Gate de migración histórico: dry-run completo, unicidad, FK, snapshots seguros y clasificación reproducible; **no** recuperación de 215 cuentas antiguas. Firebase admin sólo se exige para las partes necesarias que no sean legibles y afecten autoría presentable, moderación, retirada, media o retención. El inventario exhaustivo de eventos/rewards/forum y todo Auth Firebase no bloquea construir V2. Tampoco se eliminan esos datos sin una política independiente.

Reconciliar por categoría, no sólo total: source = imported + quarantined + rejected en el corte; already_present no suma otra vez. Verificar cuerpos, hashes, fechas, padres y cero autorías ficticias; registrar solapamientos de categorías. V1 puede seguir cambiando: usar watermark y delta/tombstones, parada final de writers necesaria para un corte consistente. V2 no escribe Firebase para mantener compatibilidad.

## 8. Live OPIN contract

Un OPIN live se crea exclusivamente por un miembro Supabase elegible, author_id=auth.uid() y origin=live. El servidor toma nombre/proyección de foto seguros, fechas y ownership. El cliente no suministra roles, presencia, contadores, actor, source o estado de moderación.

| Operación | Contrato destino |
| --- | --- |
| Crear | body y metadatos permitidos validados; clientMutationId único por actor; id/createdAt confirmados. |
| Editar | Autor actual autorizado; patch allowlist; editedAt servidor; conservar createdAt. |
| Cambiar intención/pausar/cerrar | Transición validada; estado de intención separado de visibilidad/moderación/discusión. |
| Eliminar/retirar | Autor o moderación según permiso; semántica de retención sin borrar evidencia por una vista local. |
| Comentar/responder/reaccionar/guardar | Mismo dominio que en históricos, con actor actual y entidad visible. |
| Abrir perfil | Perfil real y visible para viewer, capability explícita. |
| Solicitar privado | Política del destinatario, no propio, sin bloqueo y estado de solicitud válido. |
| Abrir privado | Conversación aceptada real y membresía vigente; jamás crea consentimiento. |

Rangos de texto, catálogo de intenciones, colores, rate limits y límites de edición deben publicarse en `ProductRulesDTO` versionado por ingeniería, contrastando reglas reales y Magic. **No están congelados números nuevos** que sustituyan reglas existentes por semejanza. Su ausencia deshabilita la mutación afectada y figura en gates; no usar constantes fixture o defaults de SQL como reglas de producto. El transporte propuesto acepta texto plano y escapa presentación; enlaces/media requieren validación de seguridad propia.

Feed distingue `mode=live|historical|all` y devuelve paginación cursor opaco estable, createdAt original, discussionActivityAt separado y capabilities por registro. Ahora puede destacar discusión reciente sin convertir al autor histórico en usuario activo. Sin filtros falsos de online, distancia, comuna o likesYou.

El catálogo de OPIN no requiere realtime para la primera lectura funcional: paginación + invalidación confirmada es válida. Si se incorpora realtime, debe publicarse y probarse; eventos autorizados invalidan/releen y no conceden acceso nuevo. No montar feed Firebase como solución temporal en V2.

## 9. Auth and onboarding contract

Un solo cliente/provider de sesión Supabase en V2. No importar AuthContext o SupabaseAuthProvider V1 completos: su grafo transitivo contiene Firebase. Reutilizar la corrección D01 —authReady derivado de loading cuando corresponda— y las garantías de scope, Result y cleanup, mediante una implementación V2 aislada. Kit actual no montado ≠ frontend V2 creado.

**Miembro elegible** significa sesión validada, cuenta no anónima, perfil activo, requisitos de confirmación Auth satisfechos y onboarding/política/edad/foto vigentes confirmados por servidor. Roles o profileRole enviados por una vista no conceden privilegios. Un usuario anónimo Supabase usa también el rol authenticated: comprobar sólo ese rol es insuficiente; verificar `is_anonymous` y estado servidor. Véase [Anonymous Sign-Ins de Supabase](https://supabase.com/docs/guides/auth/auth-anonymous).

| Estado servidor | Entrada válida | Siguiente paso / acceso |
| --- | --- | --- |
| registered | Auth creó cuenta real; respuesta explícita | Completar confirmación/política; sin datos de negocio. |
| email_confirmed_if_required | Confirmación derivada de Auth/configuración, no un checkbox | Aceptar edad/política vigentes. Si no aplica, requisito satisfecho explícitamente. |
| policy_age_accepted | Recibo durable de versión/edad en ámbito privado | Subir foto propia; sin descubrimiento, OPIN ni chat. |
| photo_pending_upload | Lease acotado y ownership confirmado | Upload validable; preview no completa onboarding. |
| photo_processing | Servidor recibió bytes y procesa | Estado observable real; sin éxito por timer. |
| photo_ready | Original privado y derivado seguro de versión actual listos | Finalización transaccional de requisitos. |
| complete | Servidor confirma todos los requisitos vigentes | Acceso a negocio sujeto a permisos de cada entidad. |
| photo_failed | Validación/proceso falló | Motivo seguro y retry permitido; no complete. |

Los estados son resumen de requisitos durables, no una cadena que el browser pueda adelantar. Un reinicio retoma el estado remoto. Nunca inferir complete de avatar_url no vacío, upload completado, `verified=true` o edad en localStorage. Si se invalida foto/política/cuenta, el servidor recalcula elegibilidad; un JWT todavía vigente no conserva por sí mismo acceso de negocio.

Campos de registro cliente: email/password, username/displayName según reglas, datos de edad requeridos y aceptación/versiones. profileRole es un dato de perfil sujeto a taxonomía publicada, distinto de profiles.role. No pedir ni escribir admin/premium/verified. La fuente exacta de edad y política es profile_private_settings, no columnas inexistentes de profiles; Auth conserva email. Para una regla 18+ precisa, ingeniería debe definir evidencia/validación adecuada: birth_year aislado no permite resolver el día de cumpleaños. No fabricar fecha o dar por superado el age gate por age_range.

Acceso bootstrap anterior a complete: sesión propia, estado onboarding, perfil propio mínimo, aceptación de política/edad, upload/proceso/foto propia, recovery/legal/logout y soporte necesario. Todos los datos de terceros y negocio quedan denegados por servidor. original del dueño para revisar su propia foto es una excepción autenticada de ownership, no acceso general al producto.

Rutas V2: públicos `/entrar`, `/crear-cuenta`, `/recuperar`, callback/reset y `/legal/:slug`; `/` resuelve a entrada o destino seguro según sesión. Onboarding autenticado sin completar en `/onboarding`; no permite saltar a negocio. `/ahora`, `/opin`, detalles, `/chat/**`, `/personas`, `/perfil`, `/u/:id`, notificaciones y ajustes requieren miembro elegible. Recovery y logout siguen disponibles con foto fallida. Los deep links guardan un retorno interno validado, sin open redirect y sin filtrar IDs privados en logs.

Login y registro retornan estados explícitos: authenticated, confirmation_required o error seguro; un signUp sin sesión no es fallo automático ni prueba de correo enviado. Recovery responde de modo no enumerante, usa callback allowlisted/sesión recovery real y reporta token inválido/usado sin cambiar password. B09 histórico requiere conciliar ruta `/reset-password`/`/restablecer`, proveedor y configuración Auth; no deducir token válido de una query demo.

La API destino `auth.getState` entrega `hydrating|signed_out|onboarding_required|ready|unavailable`, más requisitos faltantes y capabilities. Sesión cambiada → cancelar/invalidar recursos y quitar datos privados renderizados; la respuesta pendiente del usuario anterior no actualiza la vista. La UI no duplica sesión ni usa un segundo store de identidad.

## 10. Photo blur/reveal contract

### Pipeline y superficie de acceso

**Selección → lease de carga propio → original privado en cuarentena → validación servidor → normalización → derivado blurred servidor → publicación de versión ready.** La referencia durable es media ID/versión, no URL firmada ni blob URL. Cliente puede previsualizar su archivo propio; eso no produce una foto válida de cumplimiento.

Extender media_objects para purpose, photoVersion, processingState, sourceHash, recipeVersion, dimensiones y referencias de variantes cuando no haya equivalente. Una relación de foto vigente por perfil debe ser protegida y transaccional. Requests/grants por owner-viewer-version son un dominio nuevo justificado, no otra tabla de usuarios. Los nombres físicos finales se eligen después del catálogo completo.

Servidor valida owner, MIME real por decodificación, bytes, dimensiones/píxeles, orientación, EXIF/GPS, límites de recursos y tasa. JPEG/PNG/WebP como formato inicial de diseño; HEIC sólo con conversión soportada y probada. Los límites numéricos, receta y tasa se publican como `PhotoRulesDTO` versionado tras medición. No heredar 80 KiB de avatar como límite de original o 10 MiB de helper cliente como capacidad del servidor. Mientras falte esa configuración validada, canUploadPhoto=false en conexión real.

El objetivo es que se perciba una fotografía de persona dificultando el reconocimiento facial ordinario; **no una garantía de anonimato ni verificación de identidad**. Foto requerida tampoco demuestra humanidad. No añadir selfie/liveness/documento o pago por interpretar este objetivo.

Se conserva como evidencia técnica, no aceptación final, la prueba previa de 8 retratos sintéticos del ZIP: sigma 22 sobre crop 256×256 fue candidato conservador; sigma 3/8 conservaba rasgos y 32 perdía demasiada estructura. Fueron 48 variantes locales con sharp, sin fotos de usuarios ni ejecución Edge. No confundir ese parámetro con el de otro motor. Falta comparar backend elegido, tamaños pequeños/zoom, primeros planos, cuerpo entero, accesorios y casos representativos consentidos, junto con coste/memoria/cold/p95. No hace falta repetir el benchmark para redactar este contrato.

Recomendación de implementación futura: generación una vez por versión en entorno servidor compatible con el proyecto Supabase; motor y límites se certifican antes de habilitar. No se promete un worker o dependencia adicional ya desplegados. Recipe versionada e idempotente; un error jamás devuelve original como fallback de blur.

### Autorización por viewer y versión

| Operación conceptual | Entrada cliente | Validación y salida |
| --- | --- | --- |
| photo.beginUpload | file metadata, clientMutationId | Cuenta propia habilitada para bootstrap, cuota/lease; UploadOperation opaco. No acceso libre a bucket/path. |
| photo.upload | operación opaca y File propio | Transporte ligado al lease y path inmutable; progreso real o indeterminado. |
| photo.finalizeUpload | uploadOperationId | Verificar objeto real y encolar/procesar; retorna processing, no complete. |
| photo.getProcessing | operationId propio | pending/processing/ready/failed y causa segura. |
| photo.getPresentation | subjectProfileId, contexto admitido | Miembro elegible, visibilidad, block y versión; blur por defecto, sin path/original URL. |
| photo.requestReveal | ownerProfileId, photoVersion, clientMutationId | No propio, sin bloqueo, foto ready visible; request pending idempotente. |
| photo.listRevealRequests | dirección y cursor | Sólo solicitudes del owner/viewer actual, proyección mínima. |
| photo.respondReveal | requestId, grant o reject, expectedVersion | Sólo dueño; request vigente y misma versión; confirmación durable. |
| photo.revokeReveal | grantId/version, clientMutationId | Sólo dueño; revocar de modo idempotente, invalidar futuras entregas. |
| photo.readOriginal | presentationHandle opaco | Endpoint autenticado verifica owner/grant activo, versión vigente, cuentas/visibilidad/bloqueos; entrega bytes autorizados. |
| onboarding.complete | expected photoVersion | Servidor revalida todos los requisitos y confirma complete. |

Estos son nombres del **puerto cliente propuesto**, no RPC existentes. UI consume un renderer de PhotoPresentation; no construye paths ni llama Storage con service_role. El adaptador maneja transporte/token del cliente; secretos privilegiados permanecen únicamente en servidor.

Request de revelado: pending → granted/rejected/cancelled o invalidated por foto/bloqueo/cuenta. Grant activo → revoked/invalidated. No prometer expiración temporal si no la exige una regla publicada; si existe, servidor decide expired. Igual par+versión+pending es único; no lanzar spam por reabrir modal. El owner puede revocar. Viewers nunca se auto-conceden ni transfieren permiso. Reveal de A a B no concede B a A, permiso de chat o teléfono.

Nueva foto: procesar versión candidata mientras la vigente válida puede seguir visible; al activar la nueva, invalidar permisos/pending de la anterior de forma atómica. Si la candidata falla, no publicar original ni sustituir la vigente con error. Si se retira la única foto válida, volver a onboarding requerido según estado servidor; no conservar complete artificialmente.

### Revocación y prevención de fugas

Se elige para el contrato destino **endpoint autenticado de bytes con lookup en cada solicitud** del original, sin redirección a URL reutilizable. Cache-Control private,no-store; sin caché SW/CDN pública, sin original embebido en HTML, SSR, preload, srcset, metadata o DTO. Manejar rangos/reintentos con la misma validación. Las entregas ya autorizadas/en curso requieren una semántica operativa probada; no prometer retirar capturas o bytes ya descargados.

Las URLs firmadas siguen siendo utilizables hasta su expiración; revocar sólo la fila de grant no invalida una URL previamente emitida. Por eso no cumplen por sí solas la revocación de futuras solicitudes escogida aquí. Cualquier cambio a un contrato de TTL sería una revisión explícita, no una optimización silenciosa. Véase [descargas privadas de Supabase](https://supabase.com/docs/guides/storage/serving/downloads).

Derivados blurred también son privados para miembros autorizados según audiencia y blocks. No policy «authenticated puede leer todos los originales». Owner accede a su original para gestionar foto; no un reviewer arbitrario. El backend puede procesar con privilegio exclusivamente servidor y no entregar ese privilegio al browser.

Cobertura obligatoria: cards Personas, perfil, OPIN y sus snapshots, comentarios, mensajes, reply previews, favoritos, solicitudes, notificaciones, pestañas abiertas y cachés. Las proyecciones resuelven `subject/version` o devuelven none cuando pierde permiso; no fijan original avatar_url_snapshot. MVP puede omitir avatares legacy opcionales hasta disponer de derivado/procedencia seguro. Revocación, bloqueo, cambio de foto o logout invalidan handles/VM/blob URLs; limpiar DOM y caché en scope change.

## 11. Private request/chat consent contract

**Una solicitud aceptada es precondición servidor para crear/habilitar una conversación privada directa.** Ni click en perfil ni el endpoint get_or_create_direct_conversation pueden eludirla. La misma regla cubre RPC, DML directo, UPDATE de claves, realtime y cargas de media. B01 sólo arregla recursión; no implementa esta garantía.

| Transición | Actor y regla | Efecto atómico |
| --- | --- | --- |
| Sin solicitud → pending | Miembro elegible, destinatario actual válido, no propio, solicitudes permitidas, sin bloqueo/cooldown | Solicitud única por par abierto y notificación mínima. |
| pending → accepted | Sólo destinatario; revalidar estado/blocks/privacidad/elegibilidad | Crear o asociar conversación única, membresías por servidor y evento confirmado. |
| pending → rejected | Sólo destinatario | Cerrar solicitud; resultado durable; no crear conversación. |
| pending → cancelled | Sólo emisor | Cerrar; aceptación concurrente usa lock/version y obtiene estado consistente. |
| pending → expired | Sólo servidor, si regla de expiración publicada aplica | Nunca un timer de UI; no fabricar expiresAt. |
| pending → invalidated | Bloqueo, cuenta retirada o recurso de origen no elegible | Sin membresía/contacto/reveal concedidos. |
| terminal → nueva solicitud | Servidor según cooldown y ProductRulesDTO | Nueva entidad o ciclo auditado; no cambiar libremente status desde UI. |

Cambios repetidos al mismo estado devuelven éxito idempotente/estado actual cuando el actor está autorizado; una transición incompatible devuelve CONFLICT con recurso actualizado seguro. Solicitudes opuestas simultáneas no equivalen a aceptación automática salvo regla futura expresa; el servidor serializa por par. direct_key estable y único; índice de pending por dirección existente no garantiza unicidad bidireccional ni consentimiento.

Conversación accepted no prueba que siga siendo escribible: cada send verifica miembro activo, conversación vigente, elegibilidad y ningún block bilateral. sender/author=auth.uid(); clientId dedup por actor+conversación, mismo ID+payload repite resultado, mismo ID+payload distinto produce conflicto. Reply sólo a mensaje visible del mismo hilo; media propia con propósito/path ligados a conversación y permiso actual. No aceptar path a foto original de otra persona como adjunto.

Miembro no puede escribir conversation_members, conversaciones, receipts o solicitudes mediante tablas para concederse permisos. Limitar updates a campos concretos (por ejemplo muted propio); RLS de actor sin impedir cambiar conversation_id/author/recipient no es suficiente. Las funciones definer necesitan owner/search_path/EXECUTE restringidos y comprobaciones internas; pruebas por roles y DML directo son obligatorias.

Receipts: delivered/read sólo después de entrega/lectura real por destinatario autorizado; monotónicos, servidor y mensaje del mismo hilo. Remitente no marca read ajeno, no todos leídos por montar vista; delivered no es sólo INSERT confirmado. markConversationRead marca un rango real conocido y no futuros mensajes. Subscribe/reconnect deduplica y evita dobles listeners; logout retira scope.

Bloqueo: detiene nuevas solicitudes, envíos, presencia del otro y reveal; invalida pendientes/grants en una operación coherente. Historial privado ya accesible a miembros conserva retención y puede mostrarse sólo como archivo autorizado, sin habilitar send/contacto ni filtrar presencia; moderación puede denegarlo. Desbloquear no restaura solicitudes ni reveal automáticamente. allowPrivateRequests=false impide nuevas solicitudes/aceptaciones pendientes; no deshace por sí solo consentimientos de conversaciones ya aceptadas, sujetos a block y demás reglas.

Notificaciones se generan por servidor en transiciones confirmadas; contienen IDs y texto seguro sin originales, teléfonos ni metadata privada. No afirmar notificación de rechazo existente: la rama de la generación 040 antes revisada no la inserta. El listado de solicitudes debe leer su entidad canónica en ambas direcciones, no reconstruir estado desde campana.

Sin perfil actual del autor histórico, las tres capabilities de perfil/request/chat son false y las mutaciones rechazan ese target. Un comentario actual bajo ese post usa el perfil actual de quien comenta y su relación real, sin heredar la prohibición de contacto del autor histórico.

## 12. V2 field contracts

### Campos canónicos y traducción obligatoria

| Dominio / DTO V2 | Fuente observada o extensión propuesta | Regla / incompatibilidad a resolver |
| --- | --- | --- |
| Identidad actual `profile.id` | Auth UUID + profiles.id | Confirmar FK real; no otra identidad en public.users. No cambiar sus FKs sin catálogo. |
| email | Supabase Auth, ámbito propio | No agregarlo a proyección pública de profiles. |
| username/displayName/bio/profileRole | profiles.username/display_name/bio/profile_role | Patch allowlist validado; profileRole distinto de role. |
| role/premium/verified | profiles.role/is_premium/verified/verified_state | Sólo autoridad servidor; foto no activa verified. |
| ageRange | profiles.age_range | Presentación opcional, no prueba suficiente de mayoría de edad. |
| edad/política privadas | profile_private_settings | birth_year, age_gate_accepted/_at, community_policy_accepted/_version; no inventar columnas de profiles. |
| elegibilidad/onboarding | Extensión protegida de estado/requisitos | No complete escribible por cliente ni derivado sólo de avatar_url. |
| photoPresentation | media_objects + relación vigente + grants propuestos | DTO seguro, no leer avatar_url como original público. |
| preferencias | user_preferences columnas explícitas | theme/language/hidden_from_discovery/show_online_status/allow_private_requests; no preferences JSON. |
| profileVisible | profiles.profile_visible | Ausencia de visibilidad deniega perfil de terceros y discovery; no sólo filtro UI. |
| OPIN content | opin_posts.body / opin_comments.body | body es autoridad destino. Resolver legado content; comments no tiene content ni deleted_at. |
| OPIN histórica/atribución | Extensiones en tablas existentes | origin, author_id nullable condicionado, snapshot y provenance privado. |
| OPIN estado | raw legacy privado + ejes destino separados | intention/status/type legacy no se convierten por semejanza; visibilidad y discussionState con contrato explícito. |
| OPIN métricas | filas canónicas y agregados verificados separados | Sin contadores fixture o suma de actores históricos no únicos. |
| OPIN guardado | opin_saves | Favorito de publicación privado; no saved_profiles ni opin_follows. |
| OPIN follow existente | opin_follows.post_id/follower_id | Seguir un post; no autor. No obligatorio para reemplazar save MVP. |
| replyToCommentId | Extensión opin_comments | Padre real del mismo post; no referencia inventada. |
| solicitud privada | private_requests.from_user_id/to_user_id/status/conversation_id | No requester_id/recipient_id de generación distinta. Campos cancel/expire/version a extender cuando se requieran. |
| conversación | conversations.id/direct_key + conversation_members | Consentimiento obligatorio y membresías servidor. |
| mensaje privado | private_messages.sender_id/author_id/content/client_id/reply_to/media_* | Coherencia actor y media; no duplicar ocho/nueve args de RPC. |
| receipt privado | private_message_receipts.private_message_id/user_id/delivered_at/read_at | Semántica distinta de message_receipts público. |
| mensaje sala | messages.author_id/client_id/content/media_* | Campos legacy user_id→users y sender_uid no son identidad V2 canónica. Revisar constraints de compatibilidad antes de inserts. |
| salas | rooms.id/slug/name/is_active/is_indexable/category/rules | No is_public/min_age remotos; 10 filas no significan 10 salas habilitadas. |
| presencia | room_presence.last_seen_at/is_online/connection_status | Ventana de vigencia servidor + privacy/blocks; in_private_with no se expone en directorio. |
| notificación | notifications.user_id/title/message/resource_type/resource_id/is_read | Elegir is_read canónico y conciliar read/body/type legado; no source con href arbitrario. |
| bloqueo | blocks.blocker_id/blocked_id | Actor servidor, bilateral para denegar comunicación y revelado. |
| denuncia | reports.target_* y category/details | Un target tipado, no reported_user_id/reason inexistentes. OPIN/comments sí tienen columnas target remotas. |
| moderación | moderation_actions/audit_events | Permisos de servidor, acciones atómicas; no acceso por prop moderator. |
| Personas | Proyección segura de profiles, estado foto y preferencias | No requiere copiar Baúl completo ni exponer public.users; sin personas fixture. |
| favorito de perfil/interés Baúl | Recorridos actuales no acreditados en API | No forman sustituto de save OPIN ni se habilitan sin contrato propio. |

### Privacidad requerida y comportamiento servidor

Regla destino de seguridad para implementar y verificar: blocks en cualquiera de las dos direcciones oculta perfil/discovery/presencia actuales entre el par y deniega nuevas interacciones dirigidas, solicitudes y originales. Las proyecciones de OPIN/comentarios de actores canónicos bloqueados se omiten o presentan tombstone sin identidad/contenido; si un padre queda oculto no revelar su cuerpo vía reply preview. El historial privado preexistente sigue la regla de archivo de sección 11. No se atribuye un block de cuenta a todos los snapshots legacy por similitud de alias.

| Ajuste | Enforcement esperado |
| --- | --- |
| hidden_from_discovery=true | Excluir de listas/recomendaciones de terceros; no implica borrar automáticamente el perfil accesible por ruta si profile_visible lo permite. |
| profile_visible=false | Denegar proyección de perfil a terceros y nuevas acciones que requieran ese perfil; conservar acceso propio/gestión autorizada. No publicar snapshots alternativos que filtren foto original. |
| show_online_status=false | No emitir online/lastSeen a terceros en listas, perfiles o realtime; tampoco inferir desde chat abierto. |
| allow_private_requests=false | Nuevas solicitudes y aceptación de pendientes denegadas; respuesta clara sin filtrar preferencias privadas detalladas. |
| revoke/block/version photo | Cortar nuevas entregas de original y recalcular presentaciones/capabilities en todos los contextos. |

Estas reglas deben cubrir SELECT, mutations, RPC, vistas, Realtime y Storage; guardar el booleano no demuestra enforcement. Los textos de UI describen este alcance concreto. Cambiar visibilidad no borra mágicamente texto de mensajes ya recibidos; reglas de retención/moderación son independientes.

### Matriz mínima de acceso por operación

| Recurso | Anon / cuenta anónima / onboarding incompleto | Miembro elegible | Autoridad servidor |
| --- | --- | --- | --- |
| Propio bootstrap | Sólo autenticado propio y campos permitidos; anon sin sesión no | Propio | Controlar recibos/estado/privilegios. |
| Posts/comments visibles | Denegado | Leer según audiencia/blocks; crear live como propio | Importar historical, moderar y proteger origen. |
| Likes/reactions/saves | Denegado | Mutación propia sobre contenido visible; saves propios privados | Consistencia/conteos/rate limits. |
| Perfiles/discovery/foto blurred | Denegado salvo foto propia bootstrap | Proyección autorizada, sin email/legacy/private fields | Visibilidad/versiones. |
| Foto original | Sólo owner autenticado de foto propia durante gestión | Owner o grant vigente y comprobado en cada petición | Procesar/autorizar; no policy global por rol. |
| Requests/chat/messages | Denegado | Relación válida, consentimiento y membresía | Crear miembros/transiciones; impedir bypass. |
| Receipts | Denegado | Lectura contextual, registrar recepción/lectura propia válida | Timestamps y actor protegidos. |
| Rooms/messages/presence | Denegado | Catálogo y proyección permitidos, mutación actor propio | Moderación, antispam, clientId, expiración presencia. |
| Notificaciones | Denegado | Leer/markRead propias; borrar sólo si backend certificado | Crear por evento autorizado. |
| Reports | Denegado | Crear target válido y leer resumen propio seguro | Estado/notas/acciones de moderación. |
| Ledger/provenance crudo | Denegado | Denegado | Importador/auditor privado, nunca service_role browser. |

## 13. Supabase reuse/fix/extend matrix

Clasificación de **las 30 tablas expuestas**, no afirmación de que sus permisos estén listos. EXTEND incluye corregir permisos si procede. REUSE_AS_IS sólo se aplica a piezas con alcance explícito; ningún flujo de negocio completo recibe esa etiqueta por tener tabla vacía.

| Objeto canónico | Clasificación | Trabajo delimitado antes de habilitar |
| --- | --- | --- |
| audit_events | EXTEND | Eventos servidor, grants y redacción de datos privados. |
| auth_identity_links | REUSE_AFTER_FIX | Validación de links existentes; reclaim futuro opcional, fuera de gate MVP. |
| blocks | EXTEND | Cascada de requests/reveal y enforcement bilateral. |
| conversation_members | REUSE_AFTER_FIX | B01; mínimo privilegio, claves inmutables, membresía sólo servidor. |
| conversations | REUSE_AFTER_FIX | Aceptación obligatoria, unicidad y protección DML. |
| media_objects | EXTEND | Propósito/versiones/processing/variantes y acceso seguro. |
| message_reactions | REUSE_AFTER_FIX | Quitar exposición anon V2 y exigir mensaje visible/actor. |
| message_receipts | REUSE_AFTER_FIX | Modelo público/privado distinto; permisos y semántica. |
| messages | REUSE_AFTER_FIX | Actor canónico, RLS login/onboarding, clientId y campos legacy. |
| moderation_actions | EXTEND | Matriz de permisos/targets y atomicidad de moderación mínima. |
| notifications | REUSE_AFTER_FIX | Campo is_read, aislamiento, transiciones reales y un store. |
| opin_actions | REUSE_AFTER_FIX | Reconciliar métricas/rate limit sin asumir record_opin_action endpoint. |
| opin_comments | EXTEND | Snapshot histórico, author nullable condicionado, reply, body/visible. |
| opin_follows | REUSE_AFTER_FIX | Follow de post; no se usa para favoritos de persona o saves. |
| opin_likes | REUSE_AFTER_FIX | Actor actual/unicidad y separación de agregado histórico. |
| opin_posts | EXTEND | Autoría histórica sin Auth fake, provenance, estados separados y body canónico. |
| opin_reactions | REUSE_AFTER_FIX | Actor/unicidad/catálogo, métricas históricas sin doble conteo. |
| opin_saves | EXTEND | Recorrido completo guardar/desguardar/listar y grants propios. |
| private_message_receipts | REUSE_AFTER_FIX | Lectura/entrega reales; actor y contexto de conversación. |
| private_messages | REUSE_AFTER_FIX | Consentimiento, block, idempotencia y media ligados al hilo. |
| private_requests | EXTEND | Ciclo/listas/cancelación/transiciones y aceptación atómica. |
| profile_private_settings | EXTEND | Edad/política/privacidad privadas, protección y onboarding. |
| profiles | REUSE_AFTER_FIX | Proyección segura, campos remotos reales, relación foto vigente. |
| reports | REUSE_AFTER_FIX | DTO target_* / category, políticas y moderación mínima. |
| room_presence | EXTEND | Vigencia, scopes, privacidad y ausencia de actividad falsa. |
| rooms | REUSE_AFTER_FIX | Catálogo realmente habilitado y acceso miembro elegible. |
| tarot_cards | NOT_NEEDED_V2 | Fuera del MVP; no eliminar datos/objeto por este informe. |
| user_migration_map | REUSE_AFTER_FIX | Sólo mapping de cuentas reales cuando aplique; no autor histórico obligatorio. |
| user_preferences | REUSE_AFTER_FIX | Columnas explícitas, enforcement y guardado confirmado. |
| users | NOT_NEEDED_V2 como identidad | No crear segunda cuenta; examinar FKs existentes antes de cualquier retiro. |

| Pieza adicional | Clasificación | Decisión |
| --- | --- | --- |
| 10 índices CH-01 observados | REUSE_AS_IS, estructura base | Reusar donde queries coincidan; medir y revisar índices adicionales, sin duplicados V2. |
| Publicación de 6 tablas observada | REUSE_AS_IS, configuración base | No acredita delivery/permisos; certificar runtime. |
| Result/resource/scope puros CHAT2 | REUSE_AS_IS, semántica | Adaptar DTO versión 2 por documento; no false→success ni stale data. |
| Provider/loader mixto V1 | REBUILD | Supabase puro; no importar SDK Firebase transitivo. |
| Pipeline de foto | REBUILD + EXTEND | Nuevo procesamiento privado sobre media_objects/Storage canónicos. |
| Permisos reveal | EXTEND | Dominio owner/viewer/photo/version, si catálogo no tiene equivalente. |
| Ledger de OPIN | EXTEND | Privado, idempotente, sin duplicar corpus o Auth. |
| Frontend Magic | REBUILD presentación | Fuente visual, quitar stores/datos/autorrespuestas/timers de demo. |
| Baúl/Esencias/álbum/follow persona | NOT_NEEDED_V2 por defecto hasta alcance expreso | No necesarios para fingir Personas/Ahora o favoritos OPIN; no eliminarlos de V1. |

Los wrappers `supabaseProfileService`, `supabaseOpinService` y reportService actuales no pasan a V2 sin reconciliar los mismatches de la sección 12. El kit anterior con «binding disponible» certificaba llamadas/confirmaciones controladas, no todos los campos o permisos remotos. No activar capabilities por el nombre del método o por encontrar un export.

## 14. Lovable/backend responsibility boundary

| Área | Lovable, tras aprobación del contrato y alcance | Ingeniería/backend |
| --- | --- | --- |
| Aplicación nueva | Layout, navegación V2, componentes, responsive, accesibilidad y estados | Aislamiento de V1, toolchain/base, configuración y límites de integración. |
| Auth/onboarding | Formularios y flujo guiado; mostrar estado servidor | Auth único, callbacks/allowlist, recibos de edad/política, gate servidor y finalización. |
| Perfil/Personas | Vistas con DTO seguro y edición permitida | Proyección autorizada, reglas de perfil/privacidad y seguridad de foto. |
| OPIN histórico/live | Dos presentaciones, discusión actual, botones por capabilities | Schema canónico, snapshots, RLS, migración, visibilidad y reglas. |
| Foto/reveal | Upload UI, progreso real, blurred renderer y solicitudes/grant/revoke | Procesamiento, ownership, Storage, autorización de bytes y revocación. |
| Privados | UI de solicitudes, hilo, errores, pending y receipts reales | Consentimiento, miembros, atomicidad, RPC, idempotencia y block. |
| Notificaciones | Campana/página y destinos tipados | Emisión servidor, store/listener único por sesión y permisos. |
| Adaptadores Supabase | Wrappers cliente/realtime/upload **sólo para endpoints y campos aprobados** | Publicar mapping método→transporte, contratos disponibles, pruebas remotas y reglas. |
| Migración | Presentación de datos ya importados | Export, hashes, ledger, dry-run, import, reconciliación y corte. |
| Moderación | UI mínima autorizada si se entrega | Permisos/RPC/retención, escalación y auditoría. |
| Publicación/corte | Evidencia visual y build acordado en implementación futura | Entorno beta, pruebas, migración final, DNS, SW/SEO y rollback autorizado por separado. |

Lovable no diseña RLS, grants, identidad, ledger, permisos Storage/reveal ni usa service_role. Tampoco crea perfiles/posts/tablas alternativos para hacer que los fixtures parezcan funcionar. Que pueda implementar adapters no lo habilita a escoger schema o eludir el servidor con estado local.

La V2 nueva puede tener su router, provider Auth Supabase y theme propios, **una instancia de cada uno en V2**. La prohibición antigua era duplicarlos dentro de V1: no impide una aplicación nueva. Mantener V1 intacta en esta fase. No instalar el package.json del ZIP encima del proyecto actual: Magic usa TSX/Router6/Vite5 y V1 tiene otro conjunto de versiones. Elegir toolchain V2 compatible en fase autorizada, sin arrastrar depuradores y servicios mixtos.

Revisar imports transitivos: core puro de adapters no implica integración pura; loader/provider V1 alcanzan Firebase. Antes de conectar una vertical, verificar bundle/grafo V2 sin Firebase y sin SDK privilegiado; tests 1.0.0 previos no certifican ese bundle nuevo. No hay montaje V2 hecho en esta entrega.

Magic aprobado: ZIP `be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip`, 133 archivos, SHA-256 `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730`. Autoridad visual: jerarquía, cinco destinos, Inter y tokens claro/oscuro; no sus datos, roles, timers o simulaciones. Nueva obligación de foto y reveal necesita UI adicional, porque no venían completos en el prototipo.

Eliminar de caminos productivos Session/Social/Prototype providers, stores people/opins/rooms/inbox/profile/admin, simulateRequest, autorrespuestas, presencia y contadores fixture, fake upload/compression/PWA, errores por query demo, confirmación de password ficticia y eliminación de cuenta en memoria. Imágenes sintéticas son fixtures de diseño, nunca fotos de miembros. No abrir salas fixture sólo por existir en el ZIP.

Responsive/accesibilidad: validar 360/390/768/1024/1440, teclado móvil, zoom 200%, safe areas y light/dark. Hilo móvil pantalla completa con composer visible; bottom nav no tapa acciones. Modales con focus trap, retorno de foco, Escape apropiado, scroll y etiquetas; no copiar un modal Magic incompleto. Una fuente de tema en V2, persistencia sólo cuando backend confirme. Mock visual aislado en entorno de diseño sólo si una fase posterior lo autoriza y lo etiqueta; nunca fallback de datos productivos.

## 15. Lovable DTO and capability contracts

### Envoltorio común y versionado

Esta es la **interfaz destino documental**. Ingeniería publicará un objeto de puertos validado antes del wiring. No se afirma que exista como import. El contrato actual CHAT2 1.0.0 no satisface por sí solo estos DTO y no se modifica aquí.

```ts
type Result<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; retryable: boolean };

type Resource<T> = {
  status: 'idle' | 'loading' | 'populated' | 'empty' | 'error';
  data: T | null;
  error: { code: string; message: string } | null;
  scopeRevision: string;
};
type Page<T> = { items: T[]; nextCursor: string | null };
type Mutation = { clientMutationId: string };
type ProductAvailability = {
  contractVersion: '2.0.0';
  capabilitiesRevision: string;
  scopeRevision: string;
  features: Record<string, { available: boolean; reasonCode: string | null }>;
};
```

`2.0.0` es la versión objetivo del intercambio una vez implementado, distinta de la etiqueta documental 2.0.0-design. Esta fase no publica un runtime con ese número. `scopeRevision` no es JWT ni token; vincula respuestas a actor/elegibilidad/capabilities del momento. Invalidar respuestas stale y retirar datos privados al cambiar sesión/relación/foto. La revisión global no sustituye comprobaciones del servidor.

Error no es empty. NOT_FOUND/FORBIDDEN usan un mensaje seguro que no enumere contenido ajeno; una lista vacía sólo se muestra tras consulta exitosa sin filas visibles. Si el origen retorna false/{error}/undefined, decoder devuelve error, nunca ok. Un 202 de procesamiento no significa photo_ready; accepted de PWA no significa instalada. Los drafts se conservan tras error y no se guardan con datos privados en stores paralelos.

Códigos mínimos: AUTH_PENDING, AUTH_REQUIRED, ANONYMOUS_NOT_ALLOWED, ONBOARDING_REQUIRED, POLICY_REQUIRED, FORBIDDEN, NOT_FOUND, INVALID_INPUT, UNSUPPORTED, BACKEND_NOT_READY, CONSENT_REQUIRED, BLOCKED, CONFLICT, RATE_LIMITED, PHOTO_PROCESSING, PHOTO_FAILED, PHOTO_VERSION_CHANGED, SESSION_CHANGED, NOT_CONFIRMED, SERVICE_ERROR. Mensajes sanitizados, sin SQL, paths, email ajeno, tokens ni diagnóstico de privacidad que facilite enumeración. retryable no ordena reintentar una mutación automáticamente; para reintento usar el mismo clientMutationId y comprobar estado.

### DTO de autor, foto, publicación y comentario

```ts
type PhotoPresentation =
  | { kind: 'none'; alt: string; photoVersion: null }
  | {
      kind: 'blurred'; alt: string; photoVersion: string;
      presentationHandle: string; canRequestReveal: boolean;
      revealState: 'none' | 'pending' | 'granted' | 'rejected';
      canOpenOriginal: boolean;
    };

type AuthorCapabilities = {
  canOpenAuthorProfile: boolean;
  canRequestPrivateChat: boolean;
  canStartPrivateChat: boolean;
};
type AuthorVM = AuthorCapabilities & {
  authorDisplayName: string;
  authorAvatarPresentation: PhotoPresentation;
  authorProfileId: string | null;
  attribution: 'historical_snapshot' | 'canonical';
};
type CountSummary = {
  currentCount: number;
  historicalCount: number | null;
  historicalCountVerified: boolean;
};
type OpinVM = AuthorVM & {
  id: string;
  content: string;
  createdAt: string;
  editedAt: string | null;
  isHistorical: boolean;
  displayState: 'live' | 'historical_archive';
  discussionState: 'open' | 'closed';
  discussionActivityAt: string | null;
  canComment: boolean;
  canReact: boolean;
  canFavorite: boolean;
  canShare: boolean;
  canEdit: boolean;
  canRemove: boolean;
  canReport: boolean;
  isFavorited: boolean;
  myLike: boolean;
  myReactions: string[];
  likeSummary: CountSummary;
  reactionSummary: Array<CountSummary & { reaction: string }>;
  commentSummary: { visibleCount: number; hasMore: boolean };
};
type OpinCommentVM = AuthorVM & {
  id: string;
  postId: string;
  content: string;
  createdAt: string;
  isHistorical: boolean;
  replyToCommentId: string | null;
  canReply: boolean;
  canRemove: boolean;
  canReport: boolean;
};
```

UUIDs y timestamps ISO UTC llegan del backend. DTO no lleva legacy_author_id/source_id/source_hash/Storage paths ni teléfono/email de autor. `attribution` sirve para presentación, no para inferir permisos. No transportar `originalUrl` o bytes originales dentro de AuthorVM. Original se abre mediante intención explícita y renderer autenticado fresco; el estado granted no cambia automáticamente todas las fotos de la app a originales.

La proyección de nombre/avatar de snapshot puede ser inmutable en origen y estar redactada en salida por moderación/privacidad. `canStartPrivateChat` significa abrir una conversación ya consentida y accesible, no llamar get_or_create libremente. Si no hay conversación, como máximo puede existir canRequestPrivateChat. Viewer propio no recibe solicitud/chat consigo mismo.

Ejemplo conceptual de las dos publicaciones y dos autores de comentarios; son datos didácticos, no registros que deban sembrarse:

```json
{
  "historicalPostAuthor": {
    "isHistorical": true,
    "authorDisplayName": "Nombre conservado del origen",
    "authorProfileId": null,
    "authorAvatarPresentation": { "kind": "none", "alt": "Autor histórico", "photoVersion": null },
    "canOpenAuthorProfile": false,
    "canRequestPrivateChat": false,
    "canStartPrivateChat": false,
    "canComment": true,
    "canReact": true,
    "canFavorite": true
  },
  "livePostAuthor": {
    "isHistorical": false,
    "authorProfileId": "11111111-1111-4111-8111-111111111111",
    "canOpenAuthorProfile": true,
    "canRequestPrivateChat": true,
    "canStartPrivateChat": false,
    "canComment": true,
    "canReact": true,
    "canFavorite": true
  },
  "newCommentUnderHistoricalPost": {
    "isHistorical": false,
    "authorProfileId": "22222222-2222-4222-8222-222222222222",
    "canOpenAuthorProfile": true,
    "canRequestPrivateChat": false,
    "canStartPrivateChat": false
  },
  "legacyCommentWithoutLinkedAuthor": {
    "isHistorical": true,
    "authorProfileId": null,
    "canOpenAuthorProfile": false,
    "canRequestPrivateChat": false,
    "canStartPrivateChat": false
  }
}
```

Los true de interacción representan un objeto visible/open y un viewer elegible; un histórico moderado/cerrado o un viewer no autorizado reciben false. Los ejemplos son proyecciones parciales de DTO, no objetos completos de respuesta ni prueba de permisos.

### Otros DTO mínimos

| DTO | Campos públicos esenciales | Datos excluidos |
| --- | --- | --- |
| AuthState | status, ownProfileId nullable, onboarding requirements, capabilities, scopeRevision | JWT/refresh token, claims privilegiados manipulables. |
| OnboardingState | requisitos, etapa, photoOperationId propio, versión, error seguro, canRetry/canComplete | complete cliente, storage credentials de servidor. |
| Person/ProfileVM | id, nombre, bio/campos permitidos, photoPresentation, presencia autorizada o unknown/hidden, capabilities de perfil/request/chat/block | Email, birth_year privado, legacy IDs, in_private_with. |
| OwnProfileVM | campos editables propios, preferencias permitidas, estado onboarding/foto | Patch de roles/verified/premium o recibos protegidos. |
| RequestVM | id, direction, counterparty seguro, status, createdAt, expiresAt nullable real, conversationId autorizado, acciones por capability | Estado derivado de timer o campana. |
| ConversationVM | id, contraparte segura, lastMessage permitido, unreadCount real, canSend/canReadArchive | Membresías creadas en UI, previews de ocultos. |
| MessageVM | id, clientId, autor seguro, content/media presentation, createdAt, reply seguro, delivery/read reales | Original de perfil como avatar, actor arbitrario. |
| NotificationVM | id, texto seguro, createdAt, isRead, intent tipada, canMarkRead/canRemove | href libre, original, teléfono, notas de moderación. |
| RevealRequestVM | id, dirección, perfil seguro, photoVersion, state, allowedActions | Storage key o acceso a otra versión por grant antiguo. |
| ProductRulesDTO | límites/catálogos/rates/transiciones versionados y disponibles | Defaults inventados por UI. |
| PhotoRulesDTO | MIME/límites/recipeVersion y disponibilidad de proceso confirmados | Afirma verificación biométrica o capacidades no medidas. |

### Puertos invocables de destino

Todos retornan Result, salvo subscribe que devuelve unsubscribe más canal explícito de datos/estado/error. Los nombres siguientes son la interfaz a implementar; **no son una lista de RPC ya desplegadas**. Lecturas paginadas usan cursor opaco, límite según ProductRulesDTO. Mutaciones reciben clientMutationId además de los campos indicados; actor proviene de sesión validada. UUID y scopes se verifican de nuevo en servidor.

| Puerto / método | Entrada principal | Salida confirmada | Disponibilidad actual |
| --- | --- | --- | --- |
| app.getAvailability / getRules | versión cliente/contexto | ProductAvailability, ProductRulesDTO/PhotoRulesDTO | DISEÑO; reglas/remoto pendientes. |
| auth.getState / subscribe | ninguna / callbacks | AuthState / cambios con cleanup | Supabase existe; provider V2 por construir. |
| auth.signIn / signUp / signOut | credenciales/campos permitidos | estado explícito, confirmación o error | Reconciliar provider/resultados/configuración. |
| auth.requestRecovery / completeRecovery | email / password con sesión recovery | respuesta no enumerante / cambio confirmado | Callback/allowlist y errores pendientes. |
| onboarding.getState / acceptPolicyAge / complete | recibo/versiones / expectedPhotoVersion | estado servidor y requisitos | EXTENSIÓN requerida. |
| profile.getOwn / get / updateOwn | profileId en get; patch permitido en update | OwnProfileVM / ProfileVM | Campos/proyección/foto por corregir. |
| people.list | filtros admitidos/cursor | Page<PersonVM> | Proyección Supabase por implementar/certificar. |
| ahora.getSummary | contexto miembro | secciones con Resource independiente y contadores reales | Agregación futura, sin fuentes fixture. |
| opin.list / get | mode/filtros/cursor / postId | Page<OpinVM> / OpinVM | Tablas existen; contrato histórico y RLS pendientes. |
| opin.create / update / setState / remove | body/metadata / postId + patch/transición | OpinVM o retiro confirmado | Wrapper y reglas canónicas pendientes. |
| opin.listComments / addComment / reply / removeComment | postId/cursor / body / parentCommentId / commentId | Page<OpinCommentVM> / comentario / retiro | Campos/reply/autoría por extender. |
| opin.setLike / setReaction | postId, desired / reaction, desired | estado propio + summary autorizado | Reconciliar actor y permisos. |
| opin.setFavorite / listFavorites | postId, desired / cursor | estado guardado / Page<OpinVM> visible | opin_saves existe; recorrido pendiente. |
| opin.shareIntent | postId | intención interna permitida | Sólo objeto visible; no publicación externa automática. |
| requests.list / send / respond / cancel | dirección/cursor / targetProfileId / requestId+decision / requestId | Page<RequestVM> / estado confirmado | Endpoints parciales; consentimiento/listado/cancel por cerrar. |
| privateChat.list / getMessages / open | cursor / conversationId+cursor / conversationId | conversaciones / mensajes / contexto autorizado | B01/consentimiento bloquean habilitación. |
| privateChat.send / markDelivered / markRead | conversationId, clientId, payload / messageIds | MessageVM / receipts confirmados | RPC base existe; seguridad/semántica pendientes. |
| rooms.list / listMessages / send | roomId/cursor/clientId/payload | catálogo y mensajes autorizados | Login/onboarding/RLS y reglas por cerrar. |
| presence.join / heartbeat / leave / subscribe | roomId, operación idempotente | lease real / proyección autorizada | Un lifecycle por scope, no timers de online UI. |
| realtime.subscribeConversation / subscribeRoom | ID autorizado + callbacks | data/status/error/unsubscribe | Reutilizar publicación; certificar permisos/cleanup. |
| notifications.list / subscribe / markRead | cursor / callbacks / loaded IDs reales | Page<NotificationVM> / estado persistido | Contrato/read/registry por rebaselinar. |
| preferences.get / updatePrivacy / updateTheme | patch allowlist explícito | preferencias guardadas confirmadas | Enforcement pendiente; no JSON genérico. |
| safety.block / unblock / listBlocked | profileId / cursor | estado durable / lista segura | Corregir integración/cascadas; no implica report enviado. |
| safety.report / listOwnReports | targetType/targetId/category/details / cursor | id y receipt seguro / resúmenes propios | Targets remotos existen; service/RLS por corregir. |
| photo.* | Según tabla de sección 10 | estado/presentación/grant/bytes autorizados | NO IMPLEMENTADO certificado. |

Abrir conversación acepta un conversationId real; intención «contactar» desde autor usa RequestVM y nunca sustituye esa precondición con un target arbitrario. Acciones sin endpoint aprobado responden BACKEND_NOT_READY/UNSUPPORTED y capability false. El adapter no llama a un nombre de RPC supuesto para ver si funciona.

Profile.favorite, person.follow, Baúl.interest y opin.follow no se añaden como aliases. Typing, push, sesiones por dispositivo, cuenta eliminada, álbum y selfie quedan ausentes si no se entrega soporte específico; no se convierten en botones funcionales por estar dibujados en Magic. Borrar notificación no es obligatorio para leer/markRead: canRemove=false mientras falte política/endpoint certificados.

### Capabilities: fuente y resolución

Ingeniería calcula elegibilidad y estado autorizado; el host intersecta disponibilidad certificada de feature con respuesta por entidad y scope. La UI sólo consume ese resultado, sin derivar permisos por `authorProfileId != null`, `isHistorical`, props moderator o datos del store. Un true nunca sustituye autorización servidor en la mutación siguiente.

| Caso | canOpenAuthorProfile | canRequestPrivateChat | canStartPrivateChat | Interacciones OPIN |
| --- | --- | --- | --- | --- |
| Histórico sin vínculo real | false | false | false | Según objeto/viewer/backend; no dependen de reclaim. |
| Histórico con claim futuro validado | Según visibilidad | Según relación/política | Sólo conversación consentida | Según permisos; histórico sigue histórico. |
| Live, autor visible, sin conversación | Según visibilidad | Según request/política | false | Según objeto/viewer. |
| Live con conversación aceptada y accesible | Según visibilidad | Normalmente false mientras ya existe canal | true para abrir, canSend aparte | Según objeto/viewer. |
| Viewer propio | Según ruta propia | false | false | Editar sólo permiso propio; no privilegio por snapshot histórico. |
| Bloqueo/ineligibilidad/backend no listo | false o ruta propia permitida | false | false | false en la operación denegada. |

### Aceptación necesaria antes del wiring funcional

| ID | Prueba futura significativa | Criterio |
| --- | --- | --- |
| AF1-T01 | Histórico sin perfil + comentario nuevo actual + comentario legacy sin vínculo | Tres autorías/capabilities independientes, sin fake profile/chat/online. |
| AF1-T02 | Import retry, hash cambiado, crash entre ledger y destino | Un ID estable, atomicidad, sin duplicados ni pérdida de interacciones V2. |
| AF1-T03 | Seed, expirado, huérfano, retirado/moderado | Clasificación visible/auditable; archivo expirado sin resucitar intención; huérfano en cuarentena. |
| AF1-T04 | A/B/C/anon/cuenta anónima/onboarding incompleto vía HTTP y DML | Denegaciones reales, no sólo botones ocultos o service_role. |
| AF1-T05 | Cambiar author/source/status/keys/roles por API | Servidor impide autoatribución, escalación y movimiento de recursos. |
| AF1-T06 | Solicitud pendiente, accept/cancel/block concurrentes, RPC get-or-create directo | Sólo aceptación válida habilita membresía/envío; idempotencia sin bypass. |
| AF1-T07 | Upload falso, bytes/MIME/dimensiones corruptos, procesamiento falla | No complete, sin original como fallback; retry seguro. |
| AF1-T08 | Viewer no autorizado inspecciona red/DOM/preload/Storage/snapshots | Cero bytes o URL original recuperable; blurred servido según audiencia. |
| AF1-T09 | Grant, revoke, block, cambio foto, tabs/reload/ranges | Nuevas entregas denegadas tras invalidación; no grant entre versiones ni caché original. |
| AF1-T10 | Error vs vacío, false/{error}/undefined, cambio de sesión con respuestas pendientes | Error real, draft conservado y cero fuga de scope. |
| AF1-T11 | Like/reacción/save y métricas históricas | Acciones distintas, actor real, sin doble contador o personas inventadas. |
| AF1-T12 | Campana+página+chat, reconnect y logout/login otro actor | Un canal físico por scope/recurso, dedup y cleanup; receipts no por timer. |
| AF1-T13 | Privacy en segunda sesión y rutas directas | Discovery/online/requests/profile/reveal cumplen settings por servidor. |
| AF1-T14 | Responsive/teclado/zoom/foco/light-dark | Composer/CTA visibles, focus trap y labels, sin inventar datos. |
| AF1-T15 | Build/grafo V2 y navegación de auth/deep link | Cero runtime Firebase/secretos; un provider por dominio y callback recovery real. |

Son requisitos, **no tests de producto ejecutados aquí**. Las suites CHAT2 históricas de Node/SSR y el post-verify CH-01 no los sustituyen. No se lanzó build ni pruebas que escriban caches del proyecto durante esta fase de cero mutaciones de código.

## 16. Remaining blockers

| ID | Estado / responsable | Cierre verificable | Qué no debe bloquear |
| --- | --- | --- | --- |
| G-CATALOG | ABIERTO — ingeniería con canal SQL sólo lectura | Catálogo sección 3 completo y reconciliado por objeto, sin duplicados | No exige aplicar SQL para leerlo. |
| G-SECURITY | ABIERTO — CH-01/ingeniería | B01 por su proceso, menor privilegio, elegibilidad y RLS/Storage/realtime probados A/B/C/anon | No exige repetir Step2 aceptado. |
| G-OPIN-SCHEMA | ABIERTO — ingeniería | Extensión física validada de atribución/ledger/reply/estados/body y proyección | **No requiere reclaim ni author_id canónico en histórico.** |
| G-IMPORT-INTEGRITY | PENDIENTE de fase de migración — ingeniería | Export elegible, moderación/retención requerida, dry-run, hash/FK/clasificación idempotente | No inventario de cada producto Firebase ajeno a OPIN/seguridad. |
| G-AUTH-ONBOARDING | ABIERTO — ingeniería/producto | Campos y evidencia de edad/política, callback y requisitos Auth exactos, estado protegido | No liveness/documento pago. |
| G-PHOTO | ABIERTO — ingeniería | Pipeline/receta/límites probados; Storage y proyección de todas las superficies | No fotos fixture de miembros ni reconocimiento biométrico como requisito añadido. |
| G-REVEAL | ABIERTO — ingeniería | Modelo físico/ACL + endpoint autenticado de bytes + invalidación/carreras/cache | No equivale a permiso de teléfono/chat. |
| G-CONSENT | ABIERTO — ingeniería | Solicitud aceptada obligatoria en todos los caminos, membresías servidor y carreras probadas | Hotfix de recursión solo no basta. |
| G-RULES | ABIERTO — ingeniería/producto | ProductRulesDTO/PhotoRulesDTO completos: límites/catálogos/retención/rates/expiración aplicables | No puede llenarlo Lovable con límites demo. |
| G-CALLABLES | ABIERTO — ingeniería, luego Lovable | Mapping aprobado método→endpoint/schema/confirmación + availability + pruebas por vertical | Exports 1.0.0 o nombre de service no son prueba. |
| G-RELEASE | FUTURO — ingeniería/owner | Beta, migración delta, SW/SEO/cutover y autorización de despliegue | No impide preparar presentación con contrato en fase posterior aprobada. |
| OLD-OPIN-IDENTITY | **NOT_BLOCKING_MVP** | Reemplazado por atribución snapshot y vínculo nullable | Recuperación de cuentas opcional futura. |
| OLD-FIREBASE-ALL | **NO ES GATE GLOBAL DE V2** | Exigir sólo visibilidad legacy necesaria para importar/retener con seguridad | No reconstruir forum/rewards/eventos para lanzar el MVP. |

El contrato de identidad histórica ya no está abierto a la antigua pregunta «¿cómo recuperamos 264 autores antes de lanzar?». Lo pendiente es construir la representación elegida y certificar la importación. La ausencia de catálogo o pipeline no se resuelve marcando ese trabajo como listo en documentación.

Secuencia práctica: captura SQL y reglas → reconciliación física y seguridad → provider/bootstrap/foto/reveal y proyección segura → OPIN live/histórico/interacciones/ledger → solicitudes/privados/receipts y notificaciones → frontend por vertical con endpoints certificados → dry-run/import controlado y beta → delta/corte. Ingeniería puede preparar backend y Lovable presentación en paralelo en una fase autorizada; ninguna vista habilita features antes de disponibilidad real.

## 17. Architecture freeze verdict

**Congelado en esta entrega:** dirección V2 limpia/Supabase único; acceso miembro/foto; histórico interactivo sin reclaim; atribución por snapshot y author nullable condicionado; OPIN canónicos; save distinto de follow/favorito perfil; autorización reveal por viewer/versión con bytes autenticados; consentimiento privado servidor; límites de responsabilidad; forma de DTO, capacidades y resultados destino.

**No congelado como hecho remoto ni listo para implementación irrestricta:** nombres físicos de extensiones tras catálogo, permisos concretos reconciliados, configuración Auth/edad exacta, límites/catálogos numéricos de producto y receta/límites validados de foto. El documento fija cómo deben entregarse y aceptarse; no sustituye la información que falta.

Revisiones requieren registrar motivo, owner/responsable, impacto en DTO/seguridad/importación, versión y pruebas afectadas. Un ajuste de motor blur no puede degradar privacidad silenciosamente. Un claim futuro no cambia origin ni fechas. Un nuevo adapter no habilita una capability sin confirmación remota. No volver a la arquitectura dual por un error de integración.

Estado emitido: `HISTORICAL_OPIN_CONTRACT_FROZEN`; `V2_AF1_PARTIAL_SUPABASE_CATALOG`; `V2_AF1_PARTIAL_SECURITY_CONTRACT`; `V2_AF1_PARTIAL_PHOTO_CONTRACT`; `LOVABLE_HANDOFF_DRAFT_READY_FOR_OWNER_REVIEW`. **No se emiten CHACTIVO_V2_ARCHITECTURE_FREEZE_PASS global, V2_BACKEND_CONTRACTS_READY ni LOVABLE_HANDOFF_READY_FOR_OWNER_REVIEW para una entrega funcional completa.** El borrador documental se puede revisar sin cerrar artificialmente esos gates.

### Trazabilidad y trabajo efectivamente realizado

- Pedido AF1: adjunto `ae74a876-38a4-405d-a562-49c263a1e9b6/Texto pegado.txt`, leído íntegro. Sus decisiones tienen precedencia sobre el bloqueo antiguo de mapping.
- [Auditoría unificada previa](CHACTIVO_V2_UNIFIED_ARCHITECTURE_MIGRATION_AUDIT.md): inventario amplio de Magic/Firebase/Supabase y evidencia del corte 19:29:50 UTC. Se conserva intacta como historia, no se reescribe para ocultar el cambio de decisión.
- [Cierre Step2](CH01_A5_2_WINDOW_A_FINAL_CLOSURE_REPORT.md), [estado B01](CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md), hotfix/rollback congelados y `_post_close2.json`: fuentes releídas de estado y seguridad, sin ejecución.
- [Contrato de vistas 1.0.0](CHAT2_LOVABLE_CALLBACK_CONTRACT.md), `src/contracts/chat2/catalog.js`, `result.js` y modelos: fuentes de semántica existente, sin modificación o nueva certificación runtime.
- Evidencia temporal externa al repo: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-af1-20261020/readiness-evidence.json` y OpenAPI sanitizada por estructura. No se adjuntan credenciales ni exports de usuarios.

Esta fase realizó 2 GET Supabase y consultas de documentación pública. **Mutaciones remotas/Firebase=0; aplicación SQL/hotfix=0; cambios de código/config/deps/V1=0; imports OPIN=0; buckets/cuentas/proyectos creados=0; envío a Lovable=0; build/deploy/commit/push/DNS=0.** Único entregable de workspace: este MD. Comprobación final: **1.063 archivos preexistentes sin diferencias de hash, un único archivo nuevo**, 18 secciones exigidas, 30 tablas y sus 320 columnas API cubiertas, ejemplos JSON consistentes, UTF-8/fences válidos y sin credenciales locales copiadas. No es una prueba de producto o de RLS. Los cambios locales preexistentes se preservan.

## 18. Final Lovable implementation handoff draft

**BORRADOR AUTOSUFICIENTE PARA REVISIÓN DE DANIEL. NO ENVIADO. NO AUTORIZA EJECUCIÓN.** El texto de esta sección contiene el encargo de implementación futura y sus condiciones, sin exigir acceso a conversaciones anteriores. No declara listo el backend. Antes del wiring funcional, ingeniería debe entregar el catálogo reconciliado, reglas y puertos disponibles por vertical; las ausencias no se rellenan con mocks.

### 18.1 Producto y arquitectura que se debe construir

Construir **CHACTIVO V2**, una aplicación frontend nueva, limpia y separada de V1, con el diseño aprobado del ZIP Magic `be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip` (SHA-256 `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730`). Conservar marca Chactivo y dominio chactivo.com. No hay nueva marca ni una carpeta de producto distinta ya aprobada: se está preparando la integración del diseño Magic.

Operación normal exclusivamente con Supabase Auth, Database, Storage y Realtime sobre proyecto `uvggszuvxdrdbaaedqyr`. Firebase/Firestore es sólo fuente temporal de export/import histórico por ingeniería. No agregar Firebase al frontend, selector dual, fallback, dual write permanente o segunda identidad. No copiar el frontend V1 completo ni crear tablas V2 gemelas. Reusar datos, reglas y objetos canónicos de backend; adaptar los contratos que estén rotos.

Navegación principal: **Ahora, OPIN, Chat, Personas, Perfil**. Login obligatorio en esos destinos, perfiles ajenos, detalles e interacciones. No guests ni cuentas anónimas como miembros. Públicos: entrada, registro, recovery/callback y legales necesarios. Onboarding propio permanece accesible antes de ser miembro elegible; no permite consumir negocio. No abrir landings/OPIN públicos por copiar rutas V1.

MVP: Auth, foto obligatoria procesada, foto normal blurred, autorización de reveal, perfil/Personas, OPIN histórico y nuevo, comentarios/respuestas, likes/reacciones y favoritos de OPIN, solicitudes privadas, conversaciones/mensajes/receipts, bloques, notificaciones y privacidad necesaria. Fuera inicialmente: reclaim de autores históricos, verificación paga/selfie/documento, forum, eventos, rewards, gaming y featured ads. Álbum/likes de fotos, push, sesiones por dispositivo y borrado diferido no son funciones disponibles por estar dibujadas en Magic.

### 18.2 OPIN histórico y live

**Histórico**: publicación heredada elegible que mantiene contenido, fecha, atribución y procedencia, aunque su autor no tenga cuenta Supabase actual. Es una discusión que puede recibir interacción de miembros actuales. No se requiere recuperar/contactar a sus autores antes del MVP. No crear Auth users/perfiles fake ni marcar a los históricos como online para «dar vida» al feed.

Mostrar nombre conservado si existe y «Publicación histórica» de forma discreta. Sin cuenta vinculada verificada: nombre no clicable, sin perfil, sin solicitud privada y sin CTA chat; todas esas capabilities false. No llamarlo usuario borrado, anónimo o bot sin evidencia. Foto histórica segura es opcional; si falta, usar representación neutra sin retrato inventado. No fabricar un perfil para resolver un enlace.

**Interacciones nuevas sobre histórico**: comentario, reply, like/reacción, guardar y enlace interno protegido cuando lo permita el servidor. El actor nuevo siempre es miembro Supabase real. Un comentario nuevo bajo un histórico lleva su propio perfil actual y capabilities; un comentario legacy sin vínculo conserva sólo snapshot. No heredar los permisos del autor del post a quienes comentan.

**Live**: publicación creada en V2 por cuenta real elegible, author_id del actor servidor. Puede tener perfil, solicitud y conversación según visibilidad/privacidad/relación. Abrir privado significa entrar a una conversación aceptada real; no crearla sin solicitud aceptada.

Importación diseñada por ingeniería: extender opin_posts/opin_comments canónicos con origin historical/live, snapshot permitido y author_id nullable exclusivamente para histórico; raw legacy IDs/provenance/ledger privados. No crear v2_opin ni fake profiles. Reclaim futuro puede enlazar una cuenta tras prueba y auditoría, manteniendo ID, fechas, origen y todas las interacciones. No es trabajo obligatorio del MVP.

Baseline de auditoría anterior, no cifra garantizada al lanzar: 265 posts y 470 comentarios en Firestore, 0/0 en Supabase; 8 seeds, 18 huérfanos y 241 expirados. Seeds en cuarentena fuera de actividad genuina; huérfanos sin padre inventado; expirados pueden archivarse sin borrar historia ni reabrir intención original. Moderación/retirada/privacidad siguen aplicando. No llenar feed con todo el corpus sin clasificación ni sumar categorías solapadas.

Ledger único por source_system/project/collection/id, source_hash, source_updated_at, destination_id, import_state, imported_at y razones de cuarentena. Export/dry-run/reconciliación antes del import real. Retries sin duplicar, fechas originales y comment.comment → body; no dar defaults buscando/crush a datos históricos ausentes. Import y datos de seguridad/retención necesarios son trabajo de ingeniería. Reconstruir cada feature legacy Firebase no es requisito para V2.

Favorito de OPIN = guardado privado en opin_saves. No equivale a favorito de perfil, interés Baúl o follow de persona. opin_follows remoto es follow de publicación. No conectar acciones distintas a la primera tabla «parecida». Métricas históricas verificadas se separan de interacciones actuales si no hay deduplicación/autoría acreditada; no inventar actores para cuadrar cifras.

### 18.3 Auth, foto obligatoria y reveal

Un provider Auth Supabase puro en V2, sin importar el grafo mixto V1. Un router y un theme provider en la nueva aplicación, sin duplicación interna. Miembro elegible: sesión válida, cuenta no anónima, perfil activo, confirmación Auth cuando se requiera, edad/política vigentes y foto válida confirmadas por servidor. authenticated por sí solo no excluye cuentas anónimas.

Flujo: registered → email_confirmed_if_required → policy_age_accepted → photo_pending_upload → photo_processing → photo_ready → complete. Error de foto conserva photo_failed/retry. No skip, avatar vacío de cumplimiento o complete=true desde browser. Upload/preview por sí solos no completan onboarding. Recovery/legal/logout y gestión propia continúan disponibles con onboarding incompleto. Configuración Auth, evidencia exacta de edad, límites/catálogos y pipeline deben entregarlos ingeniería/producto; no inventarlos desde Magic.

Original privado; servidor valida bytes/MIME/decodificación/dimensiones/orientación/EXIF/GPS/owner/tasa, procesa y genera derivado blurred antes de publicarlo. JPEG/PNG/WebP iniciales según reglas entregadas; no prometer HEIC sin soporte. Mostrar progreso real o indeterminado. La receta candidato previa sigma22 a 256 px necesita validación en motor servidor y casos representativos; no es una certificación de anonimato. Una foto no prueba identidad/humanidad ni habilita verified.

La foto normal es el derivado del servidor. **Nunca enviar original a viewer no autorizado para desenfocarlo con CSS**, ni confiar en blur subido por cliente como derivado oficial. Cubre todas las cards, OPIN/snapshots, comentarios, mensajes/previews, perfiles y notificaciones. Sin URLs originales públicas, srcset/preloads ocultos, metadata filtrada o caché SW de originales. Derivados también respetan login, audiencia y blocks.

Reveal: solicitud por viewer y versión; sólo dueño concede/rechaza/revoca. Grant no recíproco, no permiso de chat/teléfono. Cambio de foto invalida permisos y pendientes anteriores; block también. La interfaz muestra pending/granted/rejected sólo desde respuesta real. No guardar un booleano local como permiso ni entregar la siguiente versión bajo el grant viejo.

Entrega de original mediante endpoint autenticado de bytes con autorización en cada solicitud, sin URL reutilizable, private/no-store. No sustituirlo por signed URL de una hora ni prometer revoke inmediato si la URL sigue válida. Revocación impide nuevas entregas autorizadas; no retira capturas/bytes ya descargados. Renderer elimina datos/handles/blob URLs al revocar, bloquear, cambiar foto o sesión. Ningún componente recibe service_role o construye Storage paths.

### 18.4 Privados, privacidad y seguridad

Solicitud accepted requerida en servidor antes de crear/habilitar conversación/membresías. Estados: pending, accepted, rejected, cancelled y expired sólo cuando exista regla/estado servidor; invalidated por pérdida de elegibilidad/bloqueo. Emisor cancela; destinatario acepta/rechaza; servidor resuelve carreras y cooldown. No reconstruir solicitudes enviadas desde notificaciones ni expirar con timers de frontend.

Enviar mensaje requiere miembro activo, conversación consentida y sin block. clientId estable dedup por actor+hilo, retries con mismo ID, una burbuja. Receipts delivered/read por entrega/lectura real, no retraso simulado. RLS/RPC/DML directo y media deben impedir bypass; sólo ocultar botón no cumple. Block corta nuevos requests/envíos/reveal/presencia, invalida pendientes y no se deshace automáticamente al desbloquear. Historial privado retenido sólo como archivo autorizado, sin restaurar contacto.

Privacidad mínima efectiva: hidden_from_discovery excluye discovery; profile_visible=false deniega perfil de terceros; show_online_status=false oculta online/lastSeen de todos los canales; allow_private_requests=false impide nuevas solicitudes y aceptación de pendientes. Backend aplica también blocks bilaterales, filtros de snapshots seguros y permisos de notificaciones. No prometer enforcement sólo por guardar preferencias.

Denuncia y bloqueo son operaciones distintas, con resultados distintos. Reportar targets tipados válidos; no inventar ID de usuario a partir de post/message. Moderación mínima permanece con permisos de servidor. Prop moderator, verified de actividad o una foto no otorgan admin/identidad.

### 18.5 Contrato de datos y capabilities que consume la UI

Respuesta común: `{ok:true,data}` o `{ok:false,code,message,retryable}`. false/{error}/undefined del origen no significa éxito. Resource distingue idle/loading/populated/empty/error, scopeRevision y error seguro. Vacío sólo después de consulta exitosa; draft permanece tras error. Registro sin sesión puede requerir confirmación: no afirmar correo enviado ni reintentar signUp automáticamente. No validar recovery por query demo.

Cada OpinVM incluye: id, content, createdAt, editedAt nullable, isHistorical, displayState live/historical_archive, discussionState open/closed, discussionActivityAt, authorDisplayName, authorAvatarPresentation, authorProfileId nullable, canOpenAuthorProfile, canRequestPrivateChat, canStartPrivateChat, canComment, canReact, canFavorite, canShare, canEdit, canRemove, canReport, isFavorited, myLike, myReactions, likeSummary, reactionSummary y commentSummary. Nombres/fechas reales; datos de origen y Storage no se exponen.

Autor histórico no vinculado: isHistorical=true, authorProfileId=null, canOpenAuthorProfile=false, canRequestPrivateChat=false, canStartPrivateChat=false. Puede tener canComment/canReact/canFavorite=true si viewer/objeto/backend lo permiten. Autor live: authorProfileId real y capabilities por política/relación. No deducir permisos de null checks o isHistorical. Cada CommentVM contiene su propia autoría, postId, replyToCommentId nullable, content, createdAt y capacidades canReply/canRemove/canReport.

PhotoPresentation: kind none o blurred; si blurred, photoVersion, presentationHandle opaco, revealState, canRequestReveal/canOpenOriginal. Sin originalUrl, bucket/path o tokens en props. Default blurred incluso si hay grant hasta intención explícita de abrir original autorizado. CountSummary separa currentCount y historicalCount nullable con historicalCountVerified; omitir agregados no verificados y evitar doble conteo.

ProductAvailability contiene contractVersion objetivo2.0.0, capabilitiesRevision, scopeRevision y feature.available/reasonCode. Esta especificación documental es 2.0.0-design, no un runtime publicado. Disponibilidad real de backend y autorización por entidad se intersectan. Sin endpoint certificado: capability false, estado honesto BACKEND_NOT_READY/UNSUPPORTED. El servidor vuelve a autorizar toda mutación aunque el DTO anterior tuviera true.

Puertos cliente a publicar por ingeniería, no RPC supuestas:

- app.getAvailability/getRules; auth.getState/subscribe/signIn/signUp/signOut/requestRecovery/completeRecovery; onboarding.getState/acceptPolicyAge/complete.
- profile.getOwn/get/updateOwn; people.list; ahora.getSummary con recursos independientes.
- opin.list/get/create/update/setState/remove/listComments/addComment/reply/removeComment/setLike/setReaction/setFavorite/listFavorites/shareIntent.
- requests.list/send/respond/cancel; privateChat.list/getMessages/open/send/markDelivered/markRead; rooms.list/listMessages/send; presence.join/heartbeat/leave/subscribe.
- realtime.subscribeConversation/subscribeRoom; notifications.list/subscribe/markRead; preferences.get/updatePrivacy/updateTheme; safety.block/unblock/listBlocked/report/listOwnReports.
- photo.beginUpload/upload/finalizeUpload/getProcessing/getPresentation/requestReveal/listRevealRequests/respondReveal/revokeReveal/readOriginal.

Mutaciones con clientMutationId; inputs no incluyen actor/roles/server fields arbitrarios. Lists paginadas con cursor opaco y filtros publicados. Lecturas obtienen DTO seguro, mutations devuelven entidad/estado confirmado; subscribe entrega unsubscribe y canal de error/estado. Cambio de sesión invalida peticiones pendientes y limpia recursos; ningún listener conserva datos de otro usuario. Typing/push/delete-notification sólo si se añade soporte certificado, no porque el prototipo lo simule.

### 18.6 Campos reales que el adapter debe respetar

No copiar contratos locales antiguos como schema remoto. Observado en OpenAPI del 20-10-2026, 20:13:41 UTC:

- profiles tiene age_range, no age/email ni community_policy_*; edad/política están en profile_private_settings, email en Auth. role/is_premium/verified son de sistema. Evidencia exacta de edad requiere diseño de ingeniería.
- user_preferences tiene theme, language, hidden_from_discovery, show_online_status, allow_private_requests; no preferences JSON.
- OPIN usa body como autoridad destino; posts hoy tienen body y content, a conciliar por ingeniería. Comments tienen body y status default visible, sin content/deleted_at. author_id hoy es requerido: histórico nullable exige extensión real antes del import.
- opin_follows usa post_id/follower_id; opin_saves es guardado. Reports tiene target_user/message/private_message/opin_post/opin_comment_id, category/details: usar columnas target_* exactas del mapping entregado.
- private_requests usa from_user_id/to_user_id; notifications tiene message/resource_type/resource_id/is_read junto con campos legacy a conciliar. No adivinar content/entity/read_at.
- rooms tiene is_active/is_indexable/slug/category/rules, no is_public/min_age. Catálogo permitido manda, no cantidad de filas o rooms fixture.
- Sólo bucket user-media privado está observado; no crear avatars público o buckets copiados del helper V1. media_objects se extiende para versiones/processing/variantes. Request/grants reveal y ledger pueden ser extensiones justificadas si no existe equivalente tras catálogo.

Frontend sólo recibe DTOs/callbacks. El adapter aprobado puede usar Supabase SDK cliente con las tablas/endpoints exactos publicados; ingeniería mantiene schema/RLS/Storage/seguridad. No pasar service_role al cliente o configurar un backend alternativo para superar un error.

### 18.7 Estado backend y condiciones antes de conectar

Step2 CH-01 **ya aplicado y aceptado**; no reapply, segunda Window A o rollback. B01 recursión RLS preparado y autorizado históricamente, **no aplicado según el último estado disponible**, detenido por falta de canal SQL. Este encargo no ejecuta hotfix. Hotfix de recursión no implementa consentimiento, foto o Storage.

30 tablas/9 nombres RPC expuestos no son catálogo SQL completo. Todavía se requieren: catálogo de tablas/columnas/FK/constraints/indexes/vistas/funciones/overloads/security/grants/RLS/policies/triggers/realtime/Storage; campos canónicos reconciliados; reglas de edad/Auth y producto; pipeline foto y autorización reveal; consentimiento privado; interfaces disponibles y evidencia de permisos reales. OpenAPI y GET service_role no prueban acceso seguro de usuarios.

Estados actuales: histórico producto congelado; catálogo parcial; seguridad parcial; foto parcial. Es un borrador listo para revisión del owner, **no V2_BACKEND_CONTRACTS_READY ni autorización de implementar/publicar todo**. Autoría histórica sin mapping dejó de bloquear el MVP. No reinstalar ese bloqueo ni exigir inventario de cada feature Firebase.

Ingeniería entrega por vertical: mapping método→transporte/columnas, reglas versionadas, Result/capabilities/scopes, requisitos auth, errores y prueba remota. Lovable conecta sólo lo disponible, conserva ausencia/error honesto en el resto y no lo reemplaza con localStorage. Los nombres del puerto de este documento no prueban endpoints existentes.

### 18.8 Presentación, implementación y aceptación

Conservar estructura visual y jerarquía del Magic aprobado, Inter/tokens claro-oscuro, cinco destinos. Adaptar onboarding obligatorio y reveal. Validar 360/390/768/1024/1440, safe areas, zoom200%, teclado móvil con composer visible, modal con foco atrapado/retorno/labels/reduced motion. En hilo móvil ocultar shell que estorbe y permitir volver; no superponer lista/hilo tapando teclado.

Quitar de producción todos los fixtures de personas/posts/salas/inbox/perfil/admin, providers Session/Social/Prototype, simulateRequest, autorrespuestas, timers de éxito/recibos/online, fake upload/compression/PWA y borrado ficticio. No utilizar fotos sintéticas como miembros ni inventar perfil para un histórico. Estado local sólo draft/selección/modal/pending, nunca permiso, identidad, mensaje confirmado o autoridad de datos.

Una sola infraestructura por scope de sesión para notificaciones, chat/presencia y sus listeners; sin montar dos stores al abrir campana+página. Paginación/dedup/clientId y cleanup reales; offline no activa fixtures. build/grafo V2 debe contener cero Firebase runtime y cero secretos. No reemplazar V1 ni importar su package.json/providers/servicios mixtos sin análisis.

Aceptación funcional mínima: histórico sin perfil admite interacción actual; autor del comentario tiene sus propios permisos; seeds/huérfanos/expirados correctos; import retry idempotente; pruebas por miembros A/B/C/anon/cuenta anónima/onboarding incompleto vía API; writes directos y RPC no eluden consentimiento; subida inválida no completa onboarding; ningún original llega a no autorizado; revoke/block/nueva foto cierran futuras entregas en pestañas/ranges/reload; privacy comprobada desde segunda sesión; false/error/stale nunca éxito; receipts reales; una suscripción por scope y logout sin fugas; QA responsive/foco. No declararlo aprobado con sólo mocks o captura visual.

Corte/deploy/DNS no incluidos en este borrador autorizado actual. Futuro plan debe proteger datos históricos/seguridad, writer freeze/delta/tombstones, SW/cachés/SEO y retorno seguro. Mantener login-only aunque cueste tráfico SEO salvo decisión expresa de producto. Volver al frontend V1 después de escrituras V2 no deshace datos ni replica a Firebase; diseñar contingencia que preserve esos writes, sin usar rollback de Step2 como rollback de frontend.

### 18.9 Qué debe confirmar el agente receptor a Daniel

Antes de proponer la siguiente operación, el agente debe devolver a Daniel su comprensión de estos puntos: V2 nueva y paralela; Supabase único; Magic es fuente visual con mocks; histórico interactivo sin reclaim obligatorio; autor sin vínculo no tiene perfil/chat; foto/reveal y consentimiento son garantías servidor pendientes de certificar; Step2 está aplicado y B01 es una operación distinta; el catálogo completo y los puertos siguen siendo gates funcionales. Debe nombrar la vertical que propone trabajar, la evidencia que la habilita y los gaps que no puede tratar como resueltos.

Si sólo dispone de este documento, tiene el contexto de decisiones y contratos destino suficiente para orientar ese reporte y preparar instrucciones delimitadas. **No tiene evidencia para afirmar que el backend está certificado, que la migración se ejecutó o que Lovable ya recibió/montó V2.** No debe ejecutar una acción pendiente por confundir un borrador o una autorización histórica de otra fase con la instrucción actual.

**Fin del borrador. No se envió a Lovable.**
