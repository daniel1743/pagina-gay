# CHACTIVO V2 — GATE REPORT
## V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

- **Gate**: `V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1`
- **Date**: 2026-11-03
- **Status**: `V2_1_ENTRYPOINT_ISOLATION_REPAIRED`
- **Worktree**: `v2-integration/approved`
- **Preservation Directory**: `v2-integration/preserved/v2-v2-1-entrypoint-isolation-regression-repair-r1-20261103/`

---

## 1. Context & Purpose

An independent audit performed by Codex revealed that despite prior freeze declarations (`V2_LAUNCH_V2_1_ENTRYPOINT_ISOLATION_R1 = CERTIFIED / FROZEN_100` and `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_R1 = MVP_NONFUNCTIONAL_CONTROLS_CLEANED / FROZEN_100`), several entrypoints and deferred V2.1 features were still reachable in the frontend source:
- `privateChat` was still reachable and mounted in `/chat/privados/*` and referenced in `/personas` and `/ahora`.
- `requests` (chat requests) was still reachable and mounted in `/chat/solicitudes` and referenced in `/personas` and `/ahora`.
- `/ahora` contained `ContinueSection`, exposing deferred private conversations and chat requests, with misleading header copy.
- Deep links to `/chat/privados/`, `/chat/privados/$threadId`, and `/chat/solicitudes` mounted live conversation shells instead of failing closed to `HiddenSurface`.
- Action buttons `Solicitar chat` and `Chat no disponible` were visible in the QuickView drawer of `/personas`.
- `AddPhotoTile` ("Agregar foto") was declared in `src/routes/_app/perfil.tsx`.

In accordance with strict verification rules:
`PREVIOUS_FREEZE = REOPENED_BY_REGRESSION_EVIDENCE`

No narrative defense was made. All findings were directly inspected, reproduced against source, repaired, and rigorously verified.

---

## 2. Reproduction Summary

- **Total Codex findings investigated**: 7
- **Confirmed and Reproduced**: 6
  1. `privateChat reachable/exposed`: CONFIRMED in `/personas`, `/ahora`, and `/chat/privados/*`.
  2. `requests reachable/exposed`: CONFIRMED in `/personas`, `/ahora`, and `/chat/solicitudes`.
  3. `/ahora exposes deferred surfaces`: CONFIRMED in `ContinueSection` rendering requests/conversations.
  4. `direct/deep links todavía existentes`: CONFIRMED on `/chat/privados/`, `/chat/privados/$threadId`, `/chat/solicitudes`.
  5. `Solicitar chat` control visible: CONFIRMED in `personas.tsx:102`.
  6. `Chat no disponible` control visible: CONFIRMED in `personas.tsx:108`.
- **False Positives in Runtime (Dead Code in Source)**: 1
  7. `Agregar foto adicional todavía visible`: `AddPhotoTile` was declared in `src/routes/_app/perfil.tsx` lines 101–118, but NOT rendered in the JSX of `OwnProfile` (which only mounted `MainPhotoTile`). Dead code excised completely.

---

## 3. Scope of Changes

All changes were strictly limited to frontend source within `v2-integration/approved`:
1. `src/routes/_app/chat/privados/index.tsx`: Replaced active shell with `HiddenSurface` ("El chat privado todavía no está disponible.", exits: `/chat/salas`, `/`).
2. `src/routes/_app/chat/privados/$threadId.tsx`: Replaced active thread with `HiddenSurface` (exits: `/chat/salas`, `/`).
3. `src/routes/_app/chat/solicitudes.tsx`: Replaced active shell with `HiddenSurface` ("Las solicitudes de chat todavía no están disponibles.", exits: `/chat/salas`, `/`).
4. `src/routes/_app/ahora.tsx`: Removed `ContinueSection`, removed requests/conversations hooks, simplified header to honest description ("Lo que está pasando en Chactivo en este momento."). Preserved `PeopleSection` and `RoomsList` (Principal room).
5. `src/routes/_app/personas.tsx`: Removed `ContactAction` (`Abrir chat`, `Solicitar chat`, `Chat no disponible`), removed `PENDING_FILTERS`, simplified Cover reveal label to 'Foto desenfocada'. QuickView drawer now only renders `Ver perfil`.
6. `src/routes/_app/perfil.tsx`: Excised dead `AddPhotoTile` function and unused `ImagePlusIcon` import. `MainPhotoTile` ("Principal", "Cambiar foto principal" -> `/incorporacion/foto`) preserved intact.
7. `src/test/hidden-surfaces.test.tsx`: Added `chat/privados`, `chat/privados/$threadId`, and `chat/solicitudes` to test coverage (15/15 PASS).
8. `src/test/residual-quick-wins.test.tsx`: Updated QuickView assertion to verify absent future controls and solitary presence of `Ver perfil` (9/9 PASS).
9. `src/test/v2-1-entrypoint-isolation-regression.test.tsx`: Created new comprehensive isolation regression test suite covering all repaired surfaces and deep links (7/7 PASS).

---

## 4. Certification Summary

```text
GATE =
V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

CODEX_FINDINGS_TOTAL = 7
CODEX_FINDINGS_REPRODUCED = 6
CODEX_FALSE_POSITIVES = 1

PRIVATE_CHAT_ENTRYPOINTS = ISOLATED_FAIL_CLOSED
REQUEST_ENTRYPOINTS = ISOLATED_FAIL_CLOSED
REVEAL_ENTRYPOINTS = ISOLATED_FAIL_CLOSED
OPIN_ENTRYPOINTS = ISOLATED_FAIL_CLOSED
PREMIUM_ENTRYPOINTS = ISOLATED_FAIL_CLOSED

AHORA_STATUS = PURGED_CLEAN_ROOMS_PRINCIPAL_ONLY

ADDITIONAL_PHOTO_CONTROL = REMOVED
REQUIRED_PHOTO_FLOW_PRESERVED = YES

TYPECHECK = PASS_0_ERRORS
TARGETED_TESTS = 31/31 PASS
DEEP_LINK_TESTS = 3/3 PASS_FAIL_CLOSED

PROFILE_PEOPLE_REGRESSION = ZERO
PRINCIPAL_REGRESSION = ZERO
PHOTO_REQUIRED_REGRESSION = ZERO

SOURCE_CHANGED = YES
QA_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
PUSH = NO

FINAL_VERDICT = V2_1_ENTRYPOINT_ISOLATION_REPAIRED
```
