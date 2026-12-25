# CHACTIVO V2 — MVP PRESERVATION MATRIX
## V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1`
- **Worktree**: `v2-integration/approved`

---

## Required MVP Functional Flows Certification

This matrix verifies that all essential MVP flows mandated for V2.0 launch remain 100% operational, intact, and unaffected by cleanup activities.

| Required MVP Capability | Route / Component | Underlying Capability / API | Status | Verification Evidence |
|---|---|---|---|---|
| **Registro** | `/crear-cuenta` | `auth.register` | `CERTIFIED_INTACT` | Form submits, validates email/password/nickname, handles errors |
| **Login** | `/entrar` | `auth.login` | `CERTIFIED_INTACT` | Authenticates user, preserves session state |
| **Logout** | `/perfil` -> `Ajustes` | `auth.logout` | `CERTIFIED_INTACT` | Clears credentials, redirects cleanly |
| **Password Recovery** | `/recuperar` | `auth.requestPasswordReset` | `CERTIFIED_INTACT` | Sends recovery token to user email |
| **Onboarding (Age/Norms)** | `/incorporacion` | `EligibilityGate`, `NORMS` | `CERTIFIED_INTACT` | Enforces 18+ verification, provides clear norms review |
| **Foto Principal Obligatoria** | `/incorporacion/foto` | `photo.upload`, `photo.activate` | `CERTIFIED_INTACT` | Enforces mandatory photo upload before unlocking app |
| **Cambiar Foto Principal** | `/perfil` -> `MainPhotoTile` | Navigates to `/incorporacion/foto` | `CERTIFIED_INTACT` | Direct link from own profile allows updating main avatar |
| **Profile Update** | `/perfil` | `profile.update` | `CERTIFIED_INTACT` | Inline form updates nickname and biography |
| **People List** | `/personas` | `people.list` | `CERTIFIED_INTACT` | Displays online/all users, pagination, search by nickname |
| **Public Profile** | `/u/$personId` | `people.get` | `CERTIFIED_INTACT` | Displays public avatar, nickname, bio, block/report actions |
| **Principal Room Chat** | `/chat/salas/$threadId` | `rooms.list`, `rooms.getMessages` | `CERTIFIED_INTACT` | Mounts room layout, lists messages, marks read |
| **Message Send** | `/chat/salas/$threadId` | `rooms.send` | `CERTIFIED_INTACT` | Sends chat messages with textarea input and emoji picker |
| **Safety: Block** | `/u/$personId` | `safety.block` | `CERTIFIED_INTACT` | Blocks user and updates local block list |
| **Safety: Unblock** | `/ajustes/bloqueos` | `safety.unblock` | `CERTIFIED_INTACT` | Removes blocked state for selected account |
| **Safety: Report** | `/u/$personId` | `safety.report` | `CERTIFIED_INTACT` | Submits report with structured reason and details |

---

## Photo Pipeline Integrity Note

- `Cambiar foto principal` is preserved as the single, certified photo modification action.
- Multi-photo galleries, additional photo upload tiles, album reveal controls, and client-side blurring toggles are completely omitted or isolated, eliminating user confusion while preserving core avatar management.
