# V2_MAGIC_PATTERNS_PHASE1_VISUAL_CERTIFICATION_AUDIT_R2

## Alcance y autoridad

- Repo: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
- Frontend canónico: `v2-integration/approved`
- Magic authority: `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip`
- SHA-256 verificado: `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`
- Design ID: `4ihzjfkcut2kujfyzysfuz`
- Modo: auditoría read-only; no se modificó código, `approved/`, backend, producción ni deploy.

El runner de Codex no es la fuente de capturas de este gate: `child_process.spawn` está restringido por `EPERM`. La evidencia AFTER debe provenir de CIAN desde la terminal Windows externa.

## Matriz de aceptación

| Área | MAGIC_REFERENCE | IMPLEMENTED_EXPECTATION | CRITICAL_VISUAL_POINTS | FROZEN_NEIGHBORS | PASS_CRITERIA | FAIL_CRITERIA |
|---|---|---|---|---|---|---|
| Personas | `src/pages/Personas.tsx`, `src/components/personas/PersonCard.tsx`, `RelationActions.tsx`, `ProfilePreview.tsx` | Grid QA `audit=full` denso; cuatro cards por fila en desktop; búsqueda y quick view honestos; privacidad de foto conservada | 4 columnas a 1280/1440; spacing, aspect ratio, overlays, nombre/ciudad/estado, búsqueda, ausencia de overflow; mobile sin clipping | Chat shell, navegación certificada y componentes no relacionados | Magic/Before/After a los cinco viewports; 12 perfiles QA visibles o justificadamente paginados; mismo zoom/theme; no gate stale | 3 columnas desktop, tarjetas vacías/gate, overflow, overlays inventados o diferencias no explicadas |
| Ahora | `src/pages/Ahora.tsx`, `src/data/rooms.ts`, bloques de continuación/personas/salas del ZIP | Harness `audit=full` poblado mediante QA-only; fallback visible sólo en review; OPIN/Esencias no se reactivan en producción | saludo, panel Continuar, solicitudes/chats densos, Disponibles ahora, salas, jerarquía y responsive; ausencia de account gate stale | Chat, navbar, OPIN/Esencias de producción y decisiones de producto congeladas | AFTER muestra contenido poblado en review, URL con `audit=full`, provenance externa y no cambia el runtime productivo | aparece “Necesitas una cuenta”, panel vacío, dataset no verificable o activación productiva de OPIN/Esencias |
| Notifications | `src/pages/Notifications.tsx`, `src/components/notifications/NotificationItem.tsx`, `NotificationsDropdown.tsx` | Feed visual equivalente con filtros, agrupación temporal, marcar todo y detalle modal usando contrato existente | Todas/No leídas, Hoy/Antes, timestamp, modal, Escape, foco, inert, close, mobile sheet/drawer | App shell, Chat y estados globales ya certificados | AFTER reproducible en desktop/mobile; interacción modal documentada; no mutaciones fuera del contrato | falta filtro/modal/grupos, focus escape, overlay no bloquea fondo, overflow mobile o datos no trazables |
| Privados | `src/pages/Chat.tsx`, `src/components/chat/ConversationList.tsx`, `PrivateThread.tsx` | Mantener lista, tabs y filtros contractuales existentes; no inventar Favoritos | densidad de filas, unread, preview, presencia honesta; `favorite` no existe | Chat 3-column, tabs, header, notice strip, message geometry y composer | Se muestra el bloqueo honesto y no se promete Favoritos; evidencia de contrato `ConversationVM` | aparece Favoritos sin campo/decisión, o se altera cualquier componente congelado |

## Requisitos de evidencia CIAN

Para cada área se exige un paquete `MAGIC | BEFORE | AFTER` con:

1. Captura Magic y captura Before de idéntica dimensión.
2. Captura After de CIAN en los viewports aplicables: `390x844`, `430x932`, `768x1024`, `1280x800`, `1440x900`.
3. URL exacta, incluyendo `audit=full`, theme, zoom/device scale y timestamp.
4. Commit/source hash de `v2-integration/approved` y provenance de build/review.
5. Dataset identificado como QA-only; ninguna captura basada únicamente en inspección de source.
6. Para Ahora, comprobación explícita de que no aparece el gate de cuenta.
7. Para Notifications, interacción reproducible de filtro, marcar todo, apertura, Escape, foco e inert.
8. Para Privados, prueba negativa de que Favoritos no se inventa.

## Evidencia encontrada en este workspace

No se encontró un paquete AFTER producido por CIAN. Sólo existen artefactos previos de Codex:

- `v2-integration/approved/evidence/codex-phase1-visual-recovery-r1/personas/after-desktop.jpg` — sin manifest de CIAN ni matriz completa de viewports.
- `v2-integration/approved/evidence/codex-phase1-visual-recovery-r1/ahora/harness-current.jpg` — documentado como harness stale y mostrando el gate de cuenta.
- `v2-integration/approved/evidence/codex-magic-chat-r1/` — evidencia de Chat, fuera del alcance de certificación Phase 1 actual.

No hay capturas verificables Magic/Before/After de CIAN para Personas, Ahora, Notifications o Privados con provenance completa. Por regla del gate, no se convierten porcentajes source-verified en certificación visual.

## Contrato Privados

`ConversationVM` contiene `id`, `counterparty`, `lastMessage`, `unreadCount`, `canSend` y `canReadArchive`; no contiene `favorite` ni `favorites`. Por tanto:

```text
CHAT-005 = BLOCKED_BY_CONTRACT
FAVORITES = BLOCKED_BY_CONTRACT
```

No se recomienda ni se certifica agregar el filtro Favoritos.

## Clasificación independiente

```text
PERSONAS_VISUAL_CERTIFICATION = EVIDENCE_INSUFFICIENT
AHORA_VISUAL_CERTIFICATION = EVIDENCE_INSUFFICIENT
NOTIFICATIONS_VISUAL_CERTIFICATION = EVIDENCE_INSUFFICIENT
PRIVADOS_VISUAL_CERTIFICATION = BLOCKED_BY_CONTRACT

MAGIC_PHASE1_CERTIFIED_AREAS = 0
MAGIC_PHASE1_PARTIAL_AREAS = 0
MAGIC_PHASE1_FAILED_AREAS = 0

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PATTERNS_PHASE1_VISUAL_CERTIFICATION_AUDIT_PARTIAL
```

La auditoría queda lista para re-evaluación inmediata cuando CIAN entregue las capturas AFTER y su manifest reproducible.
