# CHACTIVO V2 — CODEX FINDING REPRODUCTION ANALYSIS
## Gate: V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

- **Audit Origin**: Independent Codex Audit
- **Reopened Gate**: `V2_LAUNCH_V2_1_ENTRYPOINT_ISOLATION_R1` & `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_R1`
- **Rule**: Reproduce each finding directly against source before proposing fixes. Distinguish between actual runtime reachability and dead source code.

---

## Findings Matrix

| Finding ID | Codex Report Item | Exact File & Line Located | Public Reachable | Auth Reachable | Deep Link Reachable | Product Classification | Reproduction Status | Resolution Taken |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CF-01** | `privateChat reachable/exposed` | `src/routes/_app/personas.tsx:94`<br>`src/routes/_app/ahora.tsx:75-90`<br>`src/routes/_app/chat/privados/index.tsx`<br>`src/routes/_app/chat/privados/$threadId.tsx` | No | Yes | Yes | Deferred V2.1 | **CONFIRMED / REPRODUCED** | Removed `ContactAction` in `/personas`. Purged `ContinueSection` in `/ahora`. Converted `/chat/privados/*` routes to `HiddenSurface`. |
| **CF-02** | `requests reachable/exposed` | `src/routes/_app/personas.tsx:102`<br>`src/routes/_app/ahora.tsx:92-105`<br>`src/routes/_app/chat/solicitudes.tsx` | No | Yes | Yes | Deferred V2.1 | **CONFIRMED / REPRODUCED** | Removed `ContactAction` in `/personas`. Purged `ContinueSection` in `/ahora`. Converted `/chat/solicitudes` to `HiddenSurface`. |
| **CF-03** | `/ahora exposes deferred surfaces` | `src/routes/_app/ahora.tsx:69-125` | No | Yes | No | Deferred V2.1 | **CONFIRMED / REPRODUCED** | Removed `ContinueSection` entirely. Simplified header to honest description of live rooms. Preserved `RoomsList` (Principal room). |
| **CF-04** | `direct/deep links todavía existentes` | `src/routes/_app/chat/privados/index.tsx`<br>`src/routes/_app/chat/privados/$threadId.tsx`<br>`src/routes/_app/chat/solicitudes.tsx` | No | Yes | Yes | Deferred V2.1 | **CONFIRMED / REPRODUCED** | Replaced active components with `HiddenSurface` providing clear message and safe navigation exits (`/chat/salas`, `/`). |
| **CF-05** | `Solicitar chat` control visible | `src/routes/_app/personas.tsx:102` | No | Yes | No | Deferred V2.1 | **CONFIRMED / REPRODUCED** | Removed `ContactAction` from `QuickView`. Only `Ver perfil` (`/u/$personId`) is presented. |
| **CF-06** | `Chat no disponible` control visible | `src/routes/_app/personas.tsx:108` | No | Yes | No | Deferred V2.1 | **CONFIRMED / REPRODUCED** | Removed `ContactAction`. No disabled placeholder chat buttons displayed in MVP. |
| **CF-07** | `Agregar foto` adicional todavía visible | `src/routes/_app/perfil.tsx:101-118` | No | No (Runtime)<br>Yes (Source) | No | Non-functional / Dead Code | **FALSE POSITIVE (RUNTIME) / CONFIRMED DEAD CODE (SOURCE)** | In runtime `OwnProfile` only rendered `MainPhotoTile`. However, `AddPhotoTile` was still defined in source. Function excised completely. |

---

## Detailed Findings Analysis

### Finding CF-01: `privateChat reachable/exposed`
- **Location**:
  - `src/routes/_app/personas.tsx` line 94 had `ContactAction` attempting to render an "Abrir chat" button if a conversation already existed (`conversationId != null`).
  - `src/routes/_app/ahora.tsx` line 75 had `ContinueSection` querying `privateChat.list` and rendering active private conversation cards linking to `/chat/privados/$threadId`.
  - `src/routes/_app/chat/privados/index.tsx` rendered the full `ChatShell` and conversation inbox.
  - `src/routes/_app/chat/privados/$threadId.tsx` rendered the full `PrivateThread` component with input boxes and real-time listeners.
- **Impact**: Allowed authenticated users to open private chat windows and trigger private chat backend endpoints.
- **Resolution**:
  - `personas.tsx`: Completely removed `ContactAction`.
  - `ahora.tsx`: Completely excised `ContinueSection` and `privateChat.list` hook invocation.
  - `chat/privados/index.tsx` & `$threadId.tsx`: Replaced with `HiddenSurface` explaining that private chat is deferred to V2.1, with safe primary exit `/chat/salas` (Principal room).

### Finding CF-02: `requests reachable/exposed`
- **Location**:
  - `src/routes/_app/personas.tsx` line 102 rendered `Solicitar chat` button triggering `requests.send`.
  - `src/routes/_app/ahora.tsx` line 92 rendered pending requests in `ContinueSection` linking to `/chat/solicitudes`.
  - `src/routes/_app/chat/solicitudes.tsx` rendered active requests management UI.
- **Impact**: Allowed sending chat requests and navigating to requests queue.
- **Resolution**:
  - Removed `requests.send` call and UI buttons in `personas.tsx`.
  - Purged requests hook and display in `ahora.tsx`.
  - Converted `chat/solicitudes.tsx` into `HiddenSurface` with safe exit to `/chat/salas`.

### Finding CF-03: `/ahora exposes deferred surfaces`
- **Location**: `src/routes/_app/ahora.tsx`.
- **Impact**: Rendered `ContinueSection` for private chats and requests, and header copy stated "Continuá las conversaciones que dejaste pendientes".
- **Resolution**:
  - Removed `ContinueSection` entirely.
  - Updated header copy to: "Lo que está pasando en Chactivo en este momento."
  - Retained `PeopleSection` (conditionally gated) and `RoomsList` (Principal room `/chat/salas`).

### Finding CF-04: `direct/deep links todavía existentes`
- **Location**: TanStack Router routes `_app/chat/privados/index`, `_app/chat/privados/$threadId`, `_app/chat/solicitudes`.
- **Impact**: Direct URL navigation to `/chat/privados/123` would mount the active chat UI.
- **Resolution**: Both routes now render `HiddenSurface` unconditionally on mount. Any deep link hits a fail-closed informational screen.

### Findings CF-05 & CF-06: `Solicitar chat` / `Chat no disponible`
- **Location**: `personas.tsx` lines 102 and 108.
- **Impact**: Buttons were visible in the user QuickView drawer on `/personas`.
- **Resolution**: Removed the `ContactAction` component entirely. The drawer now solely offers `Ver perfil` -> `/u/$personId`.

### Finding CF-07: `Agregar foto` adicional todavía visible
- **Location**: `src/routes/_app/perfil.tsx` lines 101–118.
- **Investigation Detail**:
  - Inspection of `OwnProfile` component revealed:
    ```tsx
    <div className="grid grid-cols-3 gap-3">
      <MainPhotoTile photoUrl={profile?.primaryPhotoUrl ?? null} />
    </div>
    ```
  - `AddPhotoTile` was NOT included in the grid JSX.
  - However, the helper function `function AddPhotoTile() { ... }` remained in the file, which static analyzers flagged as dead/unrendered V2.1 residue.
- **Resolution**: Removed `AddPhotoTile` and `ImagePlusIcon` import. `MainPhotoTile` ("Cambiar foto principal") was preserved intact.
