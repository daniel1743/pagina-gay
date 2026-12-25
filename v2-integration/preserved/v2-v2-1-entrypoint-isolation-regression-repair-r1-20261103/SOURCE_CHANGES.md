# CHACTIVO V2 — SOURCE CHANGES LOG
## Gate: V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

- **Root Directory**: `v2-integration/approved`
- **Scope**: Frontend source in `src/routes/_app/` and test files in `src/test/`.

---

## 1. `src/routes/_app/chat/privados/index.tsx`
- **Rationale**: Prevent direct navigation and deep links from rendering active chat shell for private messages.
- **Change**:
  ```diff
  -import { ChatShell } from '../../../../components/chat/ChatShell';
  +import { createFileRoute } from '@tanstack/react-router';
  +import { HiddenSurface } from '../../../../components/feedback/HiddenSurface';
  ...
  -export function ChatPrivadosInbox() {
  -  return <ChatShell activeTab="privados">...</ChatShell>;
  -}
  +export function ChatPrivadosInbox() {
  +  return (
  +    <HiddenSurface
  +      title="El chat privado todavía no está disponible."
  +      description="El MVP de Chactivo se concentra en la sala principal y el descubrimiento de personas. El chat privado se habilitará en la siguiente etapa."
  +      primaryAction={{ label: 'Ir a la sala principal', href: '/chat/salas' }}
  +      secondaryAction={{ label: 'Volver al inicio', href: '/' }}
  +    />
  +  );
  +}
  ```

---

## 2. `src/routes/_app/chat/privados/$threadId.tsx`
- **Rationale**: Prevent direct navigation to a specific thread URL from executing real-time subscriptions and displaying conversation UI.
- **Change**: Replaced active thread component with `HiddenSurface` ("El chat privado todavía no está disponible.", primary exit `/chat/salas`, secondary `/`).

---

## 3. `src/routes/_app/chat/solicitudes.tsx`
- **Rationale**: Isolate chat requests queue from direct access.
- **Change**: Replaced active requests shell with `HiddenSurface` ("Las solicitudes de chat todavía no están disponibles.", exits `/chat/salas`, `/`).

---

## 4. `src/routes/_app/ahora.tsx`
- **Rationale**: Purge deferred features (`privateChat`, `requests`) from the live dashboard (`/ahora`).
- **Changes**:
  - Removed `ContinueSection` component.
  - Removed `requests.list` and `privateChat.list` hook invocations.
  - Removed unread requests counter calculation.
  - Simplified dashboard header:
    ```diff
    -<p className="text-sm text-neutral-400">
    -  Salas en vivo, personas cerca y tus conversaciones activas.
    -</p>
    +<p className="text-sm text-neutral-400">
    +  Lo que está pasando en Chactivo en este momento.
    +</p>
    ```
  - Preserved `PeopleSection` and `RoomsList` (Principal room).
  - Excised unused imports: `ConversationVM`, `PrivateRequestVM`, `BrandFire`.

---

## 5. `src/routes/_app/personas.tsx`
- **Rationale**: Eliminate future action buttons (`Solicitar chat`, `Abrir chat`, `Chat no disponible`) and uncertified filters from `/personas`.
- **Changes**:
  - Excised `ContactAction` entirely from the QuickView drawer.
  - QuickView drawer now contains only:
    ```tsx
    <div className="flex gap-2">
      <Link
        to="/u/$personId"
        params={{ personId: p.id }}
        className="flex-1 text-center py-2 bg-gradient-to-r from-amber-500 to-orange-500 rounded-lg text-white text-sm font-medium hover:opacity-95"
      >
        Ver perfil
      </Link>
    </div>
    ```
  - Removed unused `PENDING_FILTERS` array ("Interés mutuo", "Favoritos", "Siguiendo").
  - In `Cover` component, simplified reveal badge to `'Foto desenfocada'` (removed `'Revelado pendiente'`).
  - Excised unused icons and hooks: `SparklesIcon`, `StarIcon`, `UserCheckIcon`, `SendIcon`, `MessageCircleIcon`, `useMutation`, `useCapability`.

---

## 6. `src/routes/_app/perfil.tsx`
- **Rationale**: Clean up dead code for additional photos flagged by Codex static audit.
- **Changes**:
  - Excised unused `AddPhotoTile` declaration ("Agregar foto", "Fotos adicionales aún no disponibles").
  - Removed unused `ImagePlusIcon` import.
  - Preserved `MainPhotoTile` ("Principal", "Cambiar foto principal" -> `/incorporacion/foto`).

---

## 7. `src/test/hidden-surfaces.test.tsx`
- **Rationale**: Expand automated hidden surface coverage to cover all deferred chat routes.
- **Changes**: Added `chat/privados`, `chat/privados/$threadId`, and `chat/solicitudes` to the tested paths table.

---

## 8. `src/test/residual-quick-wins.test.tsx`
- **Rationale**: Update QuickView assertion from checking disabled button state to asserting absolute absence of V2.1 chat buttons in MVP.
- **Changes**: Verified `Solicitar chat`, `Chat no disponible`, and `Abrir chat` are absent, and only `Ver perfil` is rendered.

---

## 9. `src/test/v2-1-entrypoint-isolation-regression.test.tsx`
- **Rationale**: New regression suite certifying complete entrypoint isolation and core surface preservation.
- **Contents**:
  - Entrypoint isolation on `/personas` (no chat buttons, no filters, reveal copy honest).
  - Deferred surface isolation on `/ahora` (no ContinueSection, no chat links).
  - Additional photo cleanup on `/perfil` (dead control absent, main photo preserved).
  - Deep link fail-closed verification on `/chat/privados`, `/chat/privados/$threadId`, and `/chat/solicitudes`.
  - Core preservation of `/u/$personId` with profile data and block/report actions.
