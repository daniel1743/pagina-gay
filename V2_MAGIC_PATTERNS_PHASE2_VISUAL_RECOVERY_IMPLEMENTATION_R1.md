# V2_MAGIC_PATTERNS_PHASE2_VISUAL_RECOVERY_IMPLEMENTATION_R1

| Campo | Valor |
|---|---|
| Modo | `SURGICAL_VISUAL_IMPLEMENTATION` |
| Canonical frontend | `v2-integration/approved` |
| Magic SHA-256 | `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE` |
| Alcance | Batch A: Perfil, Solicitudes, Salas |
| Phase 1 | Congelada; Personas, Ahora, Notifications y Privados no fueron tocados |
| Backend / SQL / Production / Deploy | No |

## 1. Recon preciso previo

La comparación se hizo contra el ZIP Magic verificado y el inventario previo de fidelidad. `MATCHED`
se trató como `FROZEN_100`; sólo se editó una superficie propia de Perfil. Solicitudes y Salas
requieren cambiar `src/components/v2/ChatShell.tsx` para alterar sus filas/listas, pero ese archivo
comparte la geometría congelada de Privados. El gate exige detenerse ante ese conflicto; por eso no se
editó.

| Área | Magic files | V2 files | Matched | Partial | Missing | Blocked by data | Blocked by contract | Frozen neighbors | Files expected to change |
|---|---|---|---:|---:|---:|---:|---:|---|---|
| Perfil | `pages/OwnProfile.tsx`, `profile/PhotoManager.tsx`, `ReceivedComments.tsx`, `RelationsList.tsx`, `EditProfileModal.tsx` | `routes/_app/perfil.tsx`, `components/v2/ProfileHeader.tsx`, `ProfileEditor.tsx`, `AlbumPanel.tsx`, `RevealRequests.tsx` | 5 | 5 | 3 | 2 | 1 | Phase 1 routes; Chat shell | `src/routes/_app/perfil.tsx`, `src/components/v2/ProfileHeader.tsx` |
| Solicitudes | `components/chat/RequestsList.tsx`, `RequestPrivateModal.tsx` | `components/v2/ChatShell.tsx` (`RequestsList`), `RequestActions.tsx`, `routes/_app/chat/solicitudes.tsx` | 5 | 2 | 0 | 0 | 1 | ChatShell + Privados core | `ChatShell.tsx` (forbidden in this gate) |
| Salas | `components/chat/RoomList.tsx`, `RoomThread.tsx`, `RoomIcon.tsx`, `ParticipantsList.tsx`, `ThreadInfoPanel.tsx` | `ChatShell.tsx`, `ChatRoomInfo.tsx`, room routes, `chat-room-mark.tsx` | 7 | 4 | 1 | 1 | 1 | Chat 3-column layout, header, messages, composer | `ChatShell.tsx` (forbidden); `ChatRoomInfo.tsx` deferred |

No Magic mock API, authentication, fake counters, fake presence, fake photos, OPIN activation or
Esencias activation was copied.

## 2. Implementación aplicada — Perfil

Archivos modificados intencionalmente:

- `v2-integration/approved/src/components/v2/ProfileHeader.tsx`
- `v2-integration/approved/src/routes/_app/perfil.tsx`

Cambios contract-safe:

- Hero público pasó a una jerarquía responsive más cercana a Magic: superficie contenida, avatar
  enmarcado, identidad separada y banda de acciones.
- Ubicación sólo se muestra cuando `ProfileVM.city` existe.
- Estado `En línea` sólo se muestra cuando `ProfileVM.presence === 'online'`; no se inventan edad,
  verificación, intereses, likes ni estadísticas.
- Perfil propio recibió la misma jerarquía de hero, indicador de presencia real y separación visual
  entre metadata y acciones.
- No se habilitaron las pestañas sin contrato (`Comentarios`, `Mis OPIN`, `Relaciones`, `Reacciones`),
  ni el álbum adicional como capacidad productiva.

## 3. Solicitudes y Salas — bloqueo respetado

La base actual ya contiene los estados honestos de V2: tabs de dirección, expiración derivada de
`expiresAt`, acciones gobernadas por `canAccept/canReject/canCancel`, marcas deterministas de sala,
empty/error states y la tercera columna de sala. La recuperación pendiente es principalmente densidad,
preview, metadata social y presencia.

No se editó `ChatShell.tsx` porque es un componente compartido por Privados, y el gate declara sus
vecinos Phase 1 `FROZEN_100`. No se fabricaron autor, hora, presencia, miembros, reglas ni contadores
que `PrivateRequestVM`/`RoomVM` no proporcionen.

## 4. Estado por área

| Área | MATCHED_BEFORE | PARTIAL_BEFORE | MISSING_BEFORE | GAPS_CLOSED | BLOCKED_REMAINING | Visual parity estimate before | Visual parity estimate after |
|---|---:|---:|---:|---:|---:|---:|---:|
| PROFILE | 5 | 5 | 3 | 2 | 5 | 56% | 64% |
| REQUESTS | 5 | 2 | 0 | 0 | 3 | 74% | 74% |
| ROOMS | 7 | 4 | 1 | 0 | 6 | 70% | 70% |

Las cifras AFTER son estimaciones de alcance de implementación, no una certificación visual: en este
runner no fue posible levantar el harness y capturar los cinco viewports. No se declara paridad visual
cerrada sin evidencia externa de CIAN.

### Bloqueos restantes

- **Perfil:** edad/verificación/intereses y social badges no existen en `ProfileVM`; comentarios,
  relaciones y OPIN no tienen lecturas certificadas; álbum/likes adicionales dependen de datos/contrato.
- **Solicitudes:** las diferencias de densidad y metadata exigen editar `ChatShell.tsx`; Favoritos u
  otras acciones no se inventan.
- **Salas:** preview de último mensaje, autor, hora, presencia y participantes requieren campos que
  `RoomVM` no expresa; la lista vive dentro del ChatShell congelado.

## 5. Verificación

| Control | Resultado | Detalle |
|---|---|---|
| Typecheck | **PASS** | `cmd /c npm run typecheck` → `tsgo --noEmit`, exit 0 |
| Relevant Vitest | **ENVIRONMENT_BLOCKED** | Vitest no carga `vitest.config.ts`: `spawn EPERM` en `externalize-deps` |
| Build script | **ENVIRONMENT_BLOCKED** | `npm run build` requiere `bun`; Bun no está disponible en este runner |
| Vite directo | **ENVIRONMENT_BLOCKED** | `spawn EPERM` y fallo de carga del binario nativo Tailwind del runner |
| Visual captures | **NO GENERADAS** | Requieren el runner externo de CIAN; no se marca PASS por inspección de source |
| Frozen Phase 1 elements touched | **0** | No se editaron Personas, Ahora, Notifications, Privados ni ChatShell |
| Frozen regressions observed | **0** | No se tocó la superficie; ejecución visual pendiente de CIAN |

## OUTPUT

```
PROFILE:
MATCHED_BEFORE = 5
PARTIAL_BEFORE = 5
MISSING_BEFORE = 3
GAPS_CLOSED = 2
BLOCKED_REMAINING = 5
VISUAL_PARITY_ESTIMATE_BEFORE = 56%
VISUAL_PARITY_ESTIMATE_AFTER = 64%

REQUESTS:
MATCHED_BEFORE = 5
PARTIAL_BEFORE = 2
MISSING_BEFORE = 0
GAPS_CLOSED = 0
BLOCKED_REMAINING = 3
VISUAL_PARITY_ESTIMATE_BEFORE = 74%
VISUAL_PARITY_ESTIMATE_AFTER = 74%

ROOMS:
MATCHED_BEFORE = 7
PARTIAL_BEFORE = 4
MISSING_BEFORE = 1
GAPS_CLOSED = 0
BLOCKED_REMAINING = 6
VISUAL_PARITY_ESTIMATE_BEFORE = 70%
VISUAL_PARITY_ESTIMATE_AFTER = 70%

FROZEN_PHASE1_ELEMENTS_TOUCHED = 0
FROZEN_REGRESSIONS = 0
FILES_CHANGED = 2
UNRELATED_FILES_CHANGED = 0

TYPECHECK = PASS
BUILD = ENVIRONMENT_BLOCKED

PRODUCTION_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PATTERNS_PHASE2_VISUAL_RECOVERY_IMPLEMENTATION_PARTIAL
```

La implementación queda parcial deliberadamente: Perfil recibió recuperación visual segura; Solicitudes
y Salas requieren liberar el conflicto de `ChatShell`/contrato antes de continuar. La siguiente acción
segura es que CIAN capture Perfil en `390x844`, `430x932`, `768x1024`, `1280x800` y `1440x900`, y que
el owner decida si se descongela el componente compartido para un Batch B posterior.
