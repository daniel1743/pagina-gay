# REALTIME REQUIREMENTS MATRIX

```text
GATE = V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
MODE = LOCAL / READ_ONLY DISCOVERY + CANDIDATE_SQL_ONLY
PUBLICATION_ESPERADA = supabase_realtime
```

## 0. Método

Se partió del contrato real del frontend, no de “todas las tablas que existen”.
Búsqueda sobre `src/`:

```text
grep -rhoE "table: '[a-z_]+'" src --include='*.js' --include='*.jsx' | sort | uniq -c
```

Resultado: 17 tablas suscritas. De ellas, sólo `messages` pertenece al chat de
la sala Principal y tiene RLS/grants certificables por P04. El resto se clasifica
como diferido, no certificado o fuera del MVP. No se añade ninguna tabla “porque
existe en el código”.

## 1. Objetos requeridos

```text
REALTIME_REQUIRED_OBJECTS = public.messages
MVP_REALTIME_TABLES       = public.messages
DEFERRED_REALTIME_TABLES  = message_reactions, blocks, notifications,
                            room_presence, private_messages,
                            private_message_receipts, conversations,
                            private_typing
```

## 2. Matriz

| TABLE | FEATURE_DEPENDENCY | WHY_REALTIME_REQUIRED | QA_EVIDENCE | CLASSIFICATION | PRODUCTION_ACTION | VERIFIER | ROLLBACK_BOUNDARY | CONFIDENCE |
|---|---|---|---|---|---|---|---|---|
| `messages` | Sala Principal — chat | `src/services/supabaseChatService.js:295-331` abre el canal `supabase:room:${roomId}:messages`, se suscribe a `postgres_changes` INSERT y UPDATE filtrados por `room_id`, y reconstruye la lista. Sin publication, el chat no recibe mensajes de otros usuarios en vivo. Es el requisito funcional del MVP. | **No hay certificación QA específica de Realtime.** La evidencia QA cubre schema, RLS y mensajes (foundation 38/38, Principal500 reconciliation, operational closure), no la entrega del evento. `PRINCIPAL_REALTIME = NOT_CERTIFIED` en el ledger. | `MVP_REQUIRED` (dependencia de producto); `QA_EVIDENCE = NOT_CERTIFIED` | **ADD TO PUBLICATION** con `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql`, sólo después de P04. | `PRODUCTION_REALTIME_PUBLICATION_VERIFIER_READONLY.sql` | `MANUAL_REVIEW_REQUIRED`: quitar `messages` apaga el chat en vivo; sólo si P00 confirma que P05 la añadió. | HIGH code dependency / MEDIUM production readiness |
| `message_reactions` | Reacciones del chat | `supabaseChatService.js:332-352` se suscribe a `message_reactions` (`event: '*'`) para refrescar recuentos. Es UI del chat, pero no bloquea el envío/lectura de mensajes. | **Ninguna.** No hay paquete QA que certifique sus policies/grants. La policy legacy sólo comprueba `messages.deleted_at`, no sala activa/pública. | `DEFERRED` (`RLS_NOT_CERTIFIED`) | **NO ADD.** Queda fuera de P05 hasta certificar su RLS. Nombrado como gap. | INFO en verifier | No aplica; no se toca | LOW |
| `blocks` | Lista de bloqueados | `src/services/blockService.js:114-124` se suscribe a `blocks` (`event: '*'`, filtro `blocker_id`). La lista se carga al montar y las acciones propias pasan por RPC; el evento es refresco cross-session, no requisito del chat. Además `blocks` no tiene `REPLICA IDENTITY FULL`, por lo que los DELETE filtrados no son fiables. | S1 final repair certifica el comportamiento de block/unblock, no Realtime ni replica identity. | `DEFERRED` (`NOT_MVP_CHAT` + replica identity no certificada) | **NO ADD.** Nombrado como gap. | INFO en verifier | No aplica; no se toca | LOW |
| `notifications` | Notificaciones de sistema | `src/services/systemNotificationsService.js:299` se suscribe por `user_id`. No es parte del chat Principal ni del MVP mínimo. | Sin certificación QA de Realtime en el alcance Principal. | `DEFERRED` (`OUT_OF_MVP`) | **NO ADD.** | INFO en verifier | No aplica | LOW |
| `room_presence` | Presencia de sala | El cliente usa `SAFE_PRESENCE_POLL_MS = 30 * 1000`; el propio servicio dice que el polling sustituye al canal raw y que un stream seguro llegará en R7. No hay dependencia Realtime certificada. | Ninguna. Presencia no es un hecho certificado de Production. | `DEFERRED` / `NOT_CERTIFIED` | **NO ADD.** No se añaden tablas de presencia sólo porque existan. | INFO en verifier | No aplica | LOW |
| `private_messages` | Chat privado | `supabasePrivateChatService.js` se suscribe. El chat privado está fuera del MVP Principal y el master bundle excluye ART07/ART08. | Sin certificación en este alcance. | `DEFERRED` (`OUT_OF_MVP`) | **NO ADD.** | INFO en verifier | No aplica | N/A |
| `private_message_receipts` | Recibos de chat privado | Suscripción del chat privado; misma exclusión. | Sin certificación en este alcance. | `DEFERRED` (`OUT_OF_MVP`) | **NO ADD.** | INFO en verifier | No aplica | N/A |
| `conversations` | Chat privado | Suscripción del chat privado; misma exclusión. | Sin certificación en este alcance. | `DEFERRED` (`OUT_OF_MVP`) | **NO ADD.** | INFO en verifier | No aplica | N/A |
| `private_typing` | Indicador de escritura privada | Suscripción del chat privado; misma exclusión. | Sin certificación en este alcance. | `DEFERRED` (`OUT_OF_MVP`) | **NO ADD.** | INFO en verifier | No aplica | N/A |
| `rooms` | Lista de salas | No hay `postgres_changes` sobre `rooms`; la lista se carga por REST. | N/A | `DEFERRED` (sin dependencia Realtime) | **NO ADD.** | INFO | No aplica | HIGH |
| `profiles` | Perfil/personas | No hay `postgres_changes` sobre `profiles`; se lee por REST/RPC. | N/A | `DEFERRED` (sin dependencia Realtime) | **NO ADD.** | INFO | No aplica | HIGH |
| `reports` | Reportes | No hay suscripción. | N/A | `DEFERRED` (sin dependencia Realtime) | **NO ADD.** | INFO | No aplica | HIGH |
| `opin_posts`, `opin_comments`, `baul_cards`, `events`, `esencias`, `featured_ads`, `tickets`, `ticket_messages`, `analytics_events`, `moderation_actions`, `user_rewards` | Otras superficies | Suscripciones existentes en el frontend, fuera del MVP Principal y/o V2.1. | Sin certificación en este alcance. | `DEFERRED` (`OUT_OF_MVP`) | **NO ADD.** | INFO | No aplica | N/A |

## 3. Decisión de P05

```text
PUBLICATION_ACTION = ADD public.messages ONLY
IF messages ALREADY MEMBER = NO-OP (no duplicate)
IF publication MISSING = ABORT
IF publication FOR ALL TABLES = ABORT (manual review: publishes deferred tables)
NO OTHER TABLE IS TOUCHED
```

## 4. Realtime prerequisites / named gaps

| Requisito | Estado | Gap |
|---|---|---|
| `messages` RLS + SELECT authenticated + `messages_select_public` | P04 lo aplica y verifica | Ninguno si P04 PASS |
| `messages` publication membership | P05 lo aplica y verifica | Ninguno si P05 PASS |
| QA evidence de entrega Realtime | **NO EXISTE** | `REALTIME_QA_NOT_CERTIFIED` |
| `messages` replica identity | `REPLICA IDENTITY` no se cambia en P05 | `MESSAGES_REPLICA_IDENTITY_UNVERIFIED` (INFO) |
| `message_reactions` RLS | **NO CERTIFICADA** | `MESSAGE_REACTIONS_RLS_NOT_CERTIFIED` |
| `blocks` DELETE filtrado | Requiere `REPLICA IDENTITY FULL`, no certificado | `BLOCKS_REALTIME_DEFERRED_REPLICA_IDENTITY` |
| Presencia Realtime | No certificada; el cliente usa polling | No se añade |

## 5. Resumen

```text
MVP_REALTIME_TABLES      = public.messages
DEFERRED_REALTIME_TABLES = message_reactions, blocks, notifications,
                           room_presence, private_messages,
                           private_message_receipts, conversations,
                           private_typing
TABLES_ADDED_BY_P05      = 1
TABLES_REMOVED_BY_P05    = 0
```
