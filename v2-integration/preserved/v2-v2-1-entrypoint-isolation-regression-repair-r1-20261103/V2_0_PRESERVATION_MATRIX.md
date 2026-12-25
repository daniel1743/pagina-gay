# CHACTIVO V2 — V2.0 MVP PRESERVATION MATRIX
## Gate: V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

- **Core Rule**: Isolating deferred V2.1 surfaces must cause **ZERO REGRESSION** on certified V2.0 MVP surfaces.

---

## Preservation Verification Matrix

| Surface / Flow | Critical Features Preserved | Tested Elements | Verification Method | Regression Status |
| :--- | :--- | :--- | :--- | :--- |
| **`/personas` (People Directory)** | • User grid / cards<br>• Blurred avatar with `Foto desenfocada` badge<br>• Age and city display<br>• Pagination (Anterior, Siguiente, pages)<br>• QuickView drawer on card click<br>• `Ver perfil` primary CTA (`/u/$personId`) | Visual grid, pagination, navigation | Automated tests (`personas-pagination.test.tsx`, `v2-1-entrypoint-isolation-regression.test.tsx`) | **ZERO REGRESSION** |
| **`/u/$personId` (Public Profile)** | • Public profile header & bio<br>• Blurred main photo<br>• Age, city, presentation fields<br>• Safety actions: `Bloquear` (BlockModal)<br>• Safety actions: `Reportar` (ReportModal) | Block/Report buttons, profile data | Automated tests (`v2-1-entrypoint-isolation-regression.test.tsx`, `profile-people-safety.test.ts`) | **ZERO REGRESSION** |
| **`/perfil` (Own Profile)** | • User display & statistics<br>• `Editar perfil`<br>• `MainPhotoTile` ("Principal")<br>• `Cambiar foto principal` -> `/incorporacion/foto`<br>• Settings menu (Legal, Appearance, Logout) | Main photo tile, links, settings navigation | Automated tests (`residual-quick-wins.test.tsx`, `v2-1-entrypoint-isolation-regression.test.tsx`) | **ZERO REGRESSION** |
| **`/ahora` (Live Dashboard)** | • `PeopleSection` (gated by `presence.join`)<br>• `RoomsList` (Principal room listing)<br>• Direct entry to `/chat/salas` | Live users presence, room entrypoint | Automated tests (`v2-1-entrypoint-isolation-regression.test.tsx`) | **ZERO REGRESSION** |
| **`/chat/salas` (Principal Room)** | • ChatShell with `salas` active tab<br>• Principal room messages stream<br>• Message composer and emoji support<br>• Real-time updates<br>• Room participants drawer | Chat messages, input, sending | Automated tests (`chat-magic-fidelity-recovery.test.tsx`, `rooms-ports.test.ts`) | **ZERO REGRESSION** |
| **`/incorporacion/foto` (Mandatory Photo)** | • Mandatory profile photo upload<br>• Crop / zoom adjustments<br>• Client-side validation<br>• Upload to `profile-original`<br>• Worker generation to `profile-blurred` | File input, submit pipeline | Automated tests (`photo-mutation-ports.test.ts`, `photo-reveal-ui.test.tsx`) | **ZERO REGRESSION** |
| **Safety Controls (Block & Report)** | • Block user confirmation & mutation<br>• Report user categorization & submit<br>• Cache invalidation on block | Action triggers, modal renders | Automated tests (`v2-1-entrypoint-isolation-regression.test.tsx`, `p0-requests-block-invalidation-r1`) | **ZERO REGRESSION** |

---

## Conclusion

The isolation of V2.1 entrypoints strictly eliminated premature interaction pathways without degrading or disabling any certified V2.0 MVP workflow. All core functionality remains 100% operational.
