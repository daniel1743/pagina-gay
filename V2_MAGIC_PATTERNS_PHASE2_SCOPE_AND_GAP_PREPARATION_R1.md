# V2_MAGIC_PATTERNS_PHASE2_SCOPE_AND_GAP_PREPARATION_R1

## Alcance

Preparación read-only basada en:

- auditoría `V2_MAGIC_PATTERNS_FULL_PRODUCT_FIDELITY_AUDIT_R1`;
- ZIP Magic verificado (`C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`);
- estado actual de `v2-integration/approved`;
- decisiones congeladas: OPIN y Esencias no se activan en producción, y Favoritos continúa bloqueado por contrato.

No se modificó código, `approved/`, estilos, backend, producción, deploy ni Git.

## FROZEN_100

Phase 1 sigue pendiente de certificación externa de CIAN. Quedan fuera de cualquier propuesta de implementación inmediata:

- `src/components/v2/ChatShell.tsx` y `ChatParts.tsx`;
- tabs, header, notice strip, geometría de mensajes, composer, scroll/viewport y right panel de Chat;
- `src/routes/_app/personas.tsx`, `ahora.tsx`, `notificaciones.tsx` y el fixture `audit=full` hasta cerrar su evidencia visual;
- cualquier componente certificado de otras áreas.

## Inventario de candidatos

| AREA | MAGIC_COMPONENTS | CURRENT_V2_COMPONENTS | MATCHED | PARTIAL | MISSING | BLOCKED_BY_DATA | BLOCKED_BY_CONTRACT | BLOCKED_BY_PRODUCT_DECISION | VISUAL_PRIORITY | USER_IMPACT | IMPLEMENTATION_RISK | FILES_LIKELY_OWNED | FILES_FORBIDDEN | DEPENDENCIES | PRIORITIZATION | READINESS |
|---|---|---|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---|---|---|
| Perfil | `pages/OwnProfile.tsx`, `profile/PhotoManager.tsx`, `ReceivedComments.tsx`, `RelationsList.tsx`, `EditProfileModal.tsx` | `routes/_app/perfil.tsx`, `ProfileEditor.tsx`, `AlbumPanel.tsx`, `RevealRequests.tsx`, `ProfileHeader.tsx` | 5 | 5 | 3 | 2 | 1 | 0 | P0_PRELAUNCH | alto | medio | profile route, profile/album presentation | frozen Phase 1 routes; Chat shell | photo/album reads exist; comments/relations need certified data | Phase 2A candidate | WAIT_PHASE1, then presentation-only CAN_IMPLEMENT_NOW |
| Solicitudes | `chat/RequestsList.tsx`, `RequestPrivateModal.tsx` | `ChatShell.tsx`, `RequestsList` section, `RequestActions.tsx`, `chat/solicitudes.tsx` | 5 | 2 | 0 | 0 | 1 | 0 | P2_POSTLAUNCH | medio | bajo | request row presentation only | all frozen Chat shell geometry | existing `PrivateRequestVM`; no invented expiry/metadata | deferred polish | WAIT_PHASE1 |
| Salas | `chat/RoomList.tsx`, `RoomThread.tsx`, `RoomIcon.tsx`, `ParticipantsList.tsx`, `ThreadInfoPanel.tsx` | `ChatShell.tsx`, `ChatRoomInfo.tsx`, room routes, `chat-room-mark.tsx` | 7 | 4 | 1 | 1 | 1 | 0 | P1_PRELAUNCH | alto | medio | room rows/info only | Chat 3-column layout, header, thread geometry, composer | `RoomVM` lacks author/time/presence preview; participant data incomplete | Phase 2B after contracts | WAIT_CONTRACT |
| Chat shell residual | `Chat.tsx`, `ConversationList.tsx`, `PrivateThread.tsx`, `MessageBubble.tsx`, `ChatNotice.tsx` | `ChatShell.tsx`, `ChatParts.tsx`, `ChatRoomInfo.tsx`, `MessageReceipts.tsx`, `PresenceControls.tsx` | 12 | 8 | 4 | 1 | 2 | 0 | P1_PRELAUNCH | alto | alto | none while frozen; only regression patch | every frozen Chat component | external evidence or demonstrated regression only | no Phase 2 scope until regression | WAIT_PHASE1 |
| Modales | `ui/Modal.tsx`, `personas/ProfilePreview.tsx`, `personas/MatchModal.tsx`, `profile/EditProfileModal.tsx`, `ui/ConfirmDialog.tsx` | `ui/Modal.tsx`, embedded Personas quick view, `ProfileEditor.tsx`, `ConfirmDialog.tsx`, `AlbumPanel.tsx` | 6 | 4 | 3 | 0 | 1 | 0 | P1_PRELAUNCH | alto | medio | modal composition/a11y and profile preview | frozen Personas/Chat surfaces until Phase 1 evidence | existing `Modal` focus/inert/Escape; Match/relations data not certified | Phase 2A only after freeze release | WAIT_PHASE1 |
| Badges / identity | `ui/Badge.tsx`, `chat/IdentityBadges.tsx`, `ChatAvatar.tsx`, presence helpers | `ui/Badge.tsx`, `ChatParts.tsx`, `ProfileHeader.tsx`, Personas presence rendering | 5 | 5 | 4 | 1 | 1 | 0 | P1_PRELAUNCH | alto | alto | only token-level generic badges after contract | Chat and Personas certified neighbors | role, verification, availability and color fields absent/incomplete | Phase 2C contract work | WAIT_CONTRACT |
| Cards / lists | `personas/PersonCard.tsx`, `chat/RoomList.tsx`, `ConversationList.tsx`, `notifications/NotificationItem.tsx` | Personas cards, `ChatShell` lists, `NotificationFeed`, `PersonRow`, `ResourceView` | 8 | 6 | 3 | 2 | 1 | 0 | P1_PRELAUNCH | alto | medio | shared row/card spacing only after evidence | Phase 1 routes and Chat shell | density requires safe QA data; social previews require VM fields | Phase 2B | WAIT_BACKEND |
| Responsive residual | `useMediaQuery.ts`, responsive page compositions, mobile header/bottom nav | `AppShell.tsx`, `ChatShell.tsx`, `Modal.tsx`, Personas/Ahora layouts | 8 | 4 | 2 | 0 | 1 | 0 | P1_PRELAUNCH | alto | medio | only unverified non-frozen responsive edges | all Phase 1 and Chat frozen elements | same viewport/zoom evidence; no redesign | Phase 2A audit pass | WAIT_PHASE1 |
| Navigation / mobile | `layout/AppShell.tsx`, nav config, mobile navigation states | `components/v2/layout/AppShell.tsx`, route tree, local QA badge | 6 | 1 | 1 | 0 | 0 | 1 | P1_PRELAUNCH | alto | alto | no production nav change in Phase 2 prep | AppShell certified shell | OPIN nav visibility is an owner/product decision | Phase 2 decision packet only | WAIT_PRODUCT_DECISION |
| Esencias visual shell | `pages/Ahora.tsx`, `components/opin/EsenciaRail.tsx`, `pages/OpinFeed.tsx` data rail | `components/v2/Essences.tsx`, hidden Esencias route, proposal ports | 4 | 3 | 7 | 2 | 2 | 1 | P1_PRELAUNCH | medio | alto | comparison/spec only; no activation | Ahora and AppShell Phase 1 neighbors | product decision plus proposal/backend reads | Phase 2 discovery only | WAIT_PRODUCT_DECISION |
| OPIN visual shell | `pages/OpinFeed.tsx`, `OpinDetail.tsx`, `OPINCard.tsx`, `OPINComposer.tsx` | hidden OPIN routes, `OpinActions.tsx`, proposal/route shell | 4 | 3 | 7 | 2 | 2 | 1 | P1_PRELAUNCH | medio | alto | comparison/spec only; no activation | Ahora, nav and Chat shell | product decision, data contract and moderation reads | Phase 2 discovery only | WAIT_PRODUCT_DECISION |

## Lectura de los gaps

- **Perfil** es el mejor candidato de impacto visual: Magic tiene álbum de tres fotos, comentarios, relaciones y metadata social; V2 tiene la base de foto/privacidad, pero varias pestañas permanecen pending de forma honesta.
- **Salas** y **Badges/identity** tienen alto impacto, pero no deben resolverse con datos inventados: faltan preview social, presencia, roles/verificación y participantes en los modelos.
- **Modales** puede ganar fidelidad con primitives ya existentes, pero tocar Personas antes de cerrar Phase 1 violaría el congelamiento.
- **Cards/lists** y **Responsive residual** deben auditarse por pantalla completa, no como cambios globales de tokens que puedan reabrir Chat.
- **Solicitudes** es sólida (74% anterior) y sólo merece polish posterior; no es un P0.
- **OPIN/Esencias** se comparan como shells de Magic para preparar decisiones, pero permanecen ocultos en producción.

## Propuesta mínima de Phase 2

### Phase 2A — Profile shell + modal audit

Después de que CIAN cierre la evidencia de Phase 1, recuperar únicamente la composición visual de Perfil que ya tiene soporte: tiles/album presentation, metadata visible, tabs y preview modal. Mantener comentarios/relaciones como estados honestos hasta contar con contrato/datos.

### Phase 2B — Rooms/requests/list density

Auditar y, sólo con campos existentes, alinear filas de Salas y Solicitudes: altura, truncation, spacing, timestamps disponibles y estados. No fabricar autor/presencia/preview de sala.

### Phase 2C — Contract-gated social identity

Preparar el handoff de badges, verificación, roles, presencia y participantes. No implementar hasta que exista el contrato y la fuente de datos certificada.

### Fuera de Phase 2 implementation

OPIN, Esencias, Favoritos y cualquier activación de navegación permanecen fuera por decisión de producto/contrato. El Chat shell permanece congelado salvo regresión demostrada.

## Conteos

```text
PHASE2_CANDIDATE_AREAS = 11
P0_AREAS = 1
P1_AREAS = 9
P2_AREAS = 1

CAN_IMPLEMENT_NOW = 0
WAIT_PHASE1 = 5
WAIT_BACKEND = 1
WAIT_CONTRACT = 2
WAIT_PRODUCT_DECISION = 3

FROZEN_PHASE1_ELEMENTS_TOUCHED = 0

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO:
V2_MAGIC_PATTERNS_PHASE2_SCOPE_AND_GAP_PREPARATION_READY
```
