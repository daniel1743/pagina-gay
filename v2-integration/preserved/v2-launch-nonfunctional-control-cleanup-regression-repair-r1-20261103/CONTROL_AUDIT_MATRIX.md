# CHACTIVO V2 — CONTROL AUDIT MATRIX
## V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1`
- **Scope**: Frontend canonical `v2-integration/approved`
- **Total Controls Audited**: 62

---

### Classification Key

- `FUNCTIONAL_KEEP`: Control performs active, certified MVP capability.
- `NONFUNCTIONAL_REMOVE`: Control was dead, fake, or pointlessly visible and was excised/purged.
- `DEFERRED_V2_1_HIDE`: Future capability control hidden from MVP presentation without destroying underlying architecture.
- `DISABLED_WITH_VALID_REASON`: Control is legitimately disabled with an explicit, honest, accessible explanation provided to the user.

---

### Audit Table

| ID | Surface / Route | Control Name | Type | Visible To | Expected Behavior | Actual Behavior | Classification | Action Taken |
|---|---|---|---|---|---|---|---|---|
| C-01 | `/` (Landing) | "Entrar" | Button/Link | Public | Navigate to `/entrar` | Navigates to `/entrar` | `FUNCTIONAL_KEEP` | Preserved |
| C-02 | `/` (Landing) | "Crear cuenta" (Hero CTA) | Button/Link | Public | Navigate to `/crear-cuenta` | Navigates to `/crear-cuenta` | `FUNCTIONAL_KEEP` | Preserved |
| C-03 | `/` (Landing) | "Ver sala principal" | Button/Link | Public | Prompt registration / navigate | Navigates to `/crear-cuenta` with LockIcon | `FUNCTIONAL_KEEP` | Preserved |
| C-04 | `/` (Landing) | "Ver personas en línea" | Button/Link | Public | Prompt registration / navigate | Navigates to `/crear-cuenta` with LockIcon | `FUNCTIONAL_KEEP` | Preserved |
| C-05 | `/` (Landing) | Assistant Search Input | Form Input | Public | Search assistance topics | Filters curated assistance topics | `FUNCTIONAL_KEEP` | Preserved |
| C-06 | `/` (Landing) | Assistant Topic Chips | Buttons | Public | Set query text | Populates query and shows matched cards | `FUNCTIONAL_KEEP` | Preserved |
| C-07 | `/` (Landing) | Legal Links (Términos, Privacidad, Normas) | Links | Public | Navigate to legal surfaces | Navigates to `/legal/*` | `FUNCTIONAL_KEEP` | Preserved |
| C-08 | `/entrar` | Email/Password Inputs | Form Inputs | Unauthenticated | Collect credentials | Updates state and validates constraints | `FUNCTIONAL_KEEP` | Preserved |
| C-09 | `/entrar` | Password Visibility Toggle | Button | Unauthenticated | Toggle password mask | Toggles password input type | `FUNCTIONAL_KEEP` | Preserved |
| C-10 | `/entrar` | "Entrar a Chactivo" | Submit Button | Unauthenticated | Submit credentials | Calls `auth.login` with full error handling | `FUNCTIONAL_KEEP` | Preserved |
| C-11 | `/entrar` | "¿Olvidaste tu contraseña?" | Link | Unauthenticated | Navigate to recovery | Navigates to `/recuperar` | `FUNCTIONAL_KEEP` | Preserved |
| C-12 | `/crear-cuenta` | Registration Inputs (Email, Passwords, Nickname) | Form Inputs | Unauthenticated | Collect registration data | Full validation with client constraints | `FUNCTIONAL_KEEP` | Preserved |
| C-13 | `/crear-cuenta` | "Crear cuenta" | Submit Button | Unauthenticated | Register account | Calls `auth.register` | `FUNCTIONAL_KEEP` | Preserved |
| C-14 | `/recuperar` | "Enviar enlace" | Submit Button | Unauthenticated | Request password reset | Calls `auth.requestPasswordReset` | `FUNCTIONAL_KEEP` | Preserved |
| C-15 | `/restablecer` | "Actualizar contraseña" | Submit Button | Unauthenticated | Set new password | Calls `auth.updatePassword` | `FUNCTIONAL_KEEP` | Preserved |
| C-16 | `/incorporacion` | Age 18+ Checkbox | Form Input | Onboarding | Confirm majority age | Updates state, blocks proceed if false | `FUNCTIONAL_KEEP` | Preserved |
| C-17 | `/incorporacion` | Norms Acceptance Checkbox | Form Input | Onboarding | Legal acceptance | Disabled when `NORMS_RECORDABLE` is false | `DISABLED_WITH_VALID_REASON` | Explicit notice: "Lectura obligatoria antes de continuar" |
| C-18 | `/incorporacion` | "Continuar a la foto" | Submit Button | Onboarding | Proceed to photo step | Navigates to `/incorporacion/foto` when valid | `FUNCTIONAL_KEEP` | Preserved |
| C-19 | `/incorporacion` | "Ver preguntas frecuentes" | Link | Onboarding | Help exit | Navigates to `/faq` | `FUNCTIONAL_KEEP` | Preserved |
| C-20 | `/incorporacion/foto` | File Input (hidden + label trigger) | Input/Label | Onboarding/Auth | Trigger file chooser | Opens file dialog with image MIME filter | `FUNCTIONAL_KEEP` | Preserved |
| C-21 | `/incorporacion/foto` | "Subir foto" | Button | Onboarding/Auth | Execute upload | Runs `photo.upload` client pipeline | `FUNCTIONAL_KEEP` | Preserved |
| C-22 | `/incorporacion/foto` | "Activar foto de perfil" | Button | Onboarding/Auth | Activate verified photo | Calls `photo.activate` | `FUNCTIONAL_KEEP` | Preserved |
| C-23 | `/incorporacion/foto` | "Cancelar proceso" | Button | Onboarding/Auth | Abort upload flow | Calls `photo.cancel` | `FUNCTIONAL_KEEP` | Preserved |
| C-24 | `/perfil` | Tab "Fotos" | Tab | Authenticated | View photos tab | Active and default tab | `FUNCTIONAL_KEEP` | Preserved |
| C-25 | `/perfil` | Tab "Comentarios" | Tab | Authenticated | View comments | Deferred V2.1 feature | `DEFERRED_V2_1_HIDE` | Hidden in MVP presentation |
| C-26 | `/perfil` | Tab "Mis OPIN" | Tab | Authenticated | View user OPINs | Deferred V2.1 feature | `DEFERRED_V2_1_HIDE` | Hidden in MVP presentation |
| C-27 | `/perfil` | Tab "Reacciones" | Tab | Authenticated | View reactions | Deferred V2.1 feature | `DEFERRED_V2_1_HIDE` | Hidden in MVP presentation |
| C-28 | `/perfil` | MainPhotoTile ("Principal") | Photo Card | Authenticated | Display main photo | Displays current blurred/original avatar | `FUNCTIONAL_KEEP` | Preserved |
| C-29 | `/perfil` | "Cambiar foto principal" | Link/Button | Authenticated | Change main photo | Navigates to `/incorporacion/foto` | `FUNCTIONAL_KEEP` | Preserved |
| C-30 | `/perfil` | "Agregar foto" (`AddPhotoTile`) | Tile Button | Authenticated | Add gallery photos | Unimplemented gallery feature | `NONFUNCTIONAL_REMOVE` | Excised dead code from `perfil.tsx` |
| C-31 | `/perfil` | "Editar perfil" | Button | Authenticated | Edit nickname/bio/fields | Opens inline edit form | `FUNCTIONAL_KEEP` | Preserved |
| C-32 | `/perfil` | "Guardar cambios" | Submit Button | Authenticated | Save profile changes | Calls `profile.update` | `FUNCTIONAL_KEEP` | Preserved |
| C-33 | `/perfil` | "Cancelar" (Edit Mode) | Button | Authenticated | Abort profile edit | Resets form state | `FUNCTIONAL_KEEP` | Preserved |
| C-34 | `/perfil` | "Ver como otros" | Link/Button | Authenticated | View public profile | Navigates to `/u/$myPersonId` | `FUNCTIONAL_KEEP` | Preserved |
| C-35 | `/perfil` | Settings Links (`privacidad`, `notificaciones`, `apariencia`, `bloqueos`) | List Links | Authenticated | Open certified settings | Navigates to `/ajustes/*` | `FUNCTIONAL_KEEP` | Preserved |
| C-36 | `/perfil` | "Seguridad y verificación" | List Item | Authenticated | Security config | Uncertified capability | `DISABLED_WITH_VALID_REASON` | Rendered as text with "(Pendiente)" |
| C-37 | `/perfil` | "Eliminar cuenta" | List Item | Authenticated | Account deletion | Uncertified capability | `DISABLED_WITH_VALID_REASON` | Rendered as text with "(Pendiente)" |
| C-38 | `/personas` | Filter Chip "Todos" | Chip Button | Authenticated | Show all users | Sets active filter state | `FUNCTIONAL_KEEP` | Preserved |
| C-39 | `/personas` | Filter Chip "En línea" | Chip Button | Authenticated | Filter online users | Sets active filter state | `FUNCTIONAL_KEEP` | Preserved |
| C-40 | `/personas` | Search Nickname Input | Form Input | Authenticated | Filter cards by nickname | Updates query and filters displayed list | `FUNCTIONAL_KEEP` | Preserved |
| C-41 | `/personas` | Person Card Click | Card Button | Authenticated | Open QuickView drawer | Opens drawer with person details | `FUNCTIONAL_KEEP` | Preserved |
| C-42 | `/personas` | QuickView "Ver perfil" (active) | Link | Authenticated | Go to public profile | Navigates to `/u/$personId` | `FUNCTIONAL_KEEP` | Preserved |
| C-43 | `/personas` | QuickView "Ver perfil" (disabled fallback) | Button | Authenticated | Fallback when cannot open | Disabled with `title="Pendiente de habilitación"` | `DISABLED_WITH_VALID_REASON` | Added explicit explanation title |
| C-44 | `/personas` | QuickView "Solicitar chat" | Button | Authenticated | Request private chat | Deferred V2.1 private chat | `NONFUNCTIONAL_REMOVE` | Excised completely from QuickView |
| C-45 | `/personas` | QuickView "Chat no disponible" | Button | Authenticated | Fake unavailable state | Misleading stub control | `NONFUNCTIONAL_REMOVE` | Excised completely from QuickView |
| C-46 | `/personas` | QuickView "Abrir chat" | Button | Authenticated | Open private chat | Deferred V2.1 private chat | `NONFUNCTIONAL_REMOVE` | Excised completely from QuickView |
| C-47 | `/personas` | Pagination "Anterior" / "Siguiente" | Buttons | Authenticated | Page people list | Calls `people.list` with page cursor | `FUNCTIONAL_KEEP` | Preserved |
| C-48 | `/u/$personId` | "Bloquear usuario" | Button | Authenticated | Block person | Calls `safety.block` with confirmation | `FUNCTIONAL_KEEP` | Preserved |
| C-49 | `/u/$personId` | "Reportar perfil" | Button | Authenticated | Report person | Opens report dialog and calls `safety.report` | `FUNCTIONAL_KEEP` | Preserved |
| C-50 | `/u/$personId` | Back Navigation | Link | Authenticated | Return to people list | Navigates to `/personas` | `FUNCTIONAL_KEEP` | Preserved |
| C-51 | `/ahora` | `ContinueSection` | Card Section | Authenticated | Resume private chats | Deferred V2.1 conversations | `DEFERRED_V2_1_HIDE` | Purged from `/ahora` |
| C-52 | `/ahora` | People Online List | Section / Cards | Authenticated | View active people | Links to `/personas` and profiles | `FUNCTIONAL_KEEP` | Preserved |
| C-53 | `/ahora` | Rooms Section ("Sala principal") | Section / Cards | Authenticated | Access chat rooms | Links to `/chat/salas/$threadId` | `FUNCTIONAL_KEEP` | Preserved |
| C-54 | `/chat/salas` | Room Selection Tile | Card / Link | Authenticated | Enter room | Navigates to `/chat/salas/sala-principal` | `FUNCTIONAL_KEEP` | Preserved |
| C-55 | `/chat/salas/$threadId` | Message Input (Composer) | Textarea | Authenticated | Compose chat message | Controlled input with character count | `FUNCTIONAL_KEEP` | Preserved |
| C-56 | `/chat/salas/$threadId` | "Enviar mensaje" | Submit Button | Authenticated | Send chat message | Calls `rooms.send` with optimistic update | `FUNCTIONAL_KEEP` | Preserved |
| C-57 | `/chat/salas/$threadId` | Emoji Picker Trigger | Button | Authenticated | Open emoji palette | Toggles emoji dropdown | `FUNCTIONAL_KEEP` | Preserved |
| C-58 | `/chat/salas/$threadId` | "Adjuntar imagen" | Button | Authenticated | Attach image | Deferred V2.1 chat media | `DISABLED_WITH_VALID_REASON` | Explicit title & aria explanation |
| C-59 | `/chat/salas/$threadId` | Header Options Menu | Dropdown Trigger| Authenticated | Room options | Opens menu with Normas and Participants | `FUNCTIONAL_KEEP` | Preserved |
| C-60 | `/ajustes/privacidad` | Privacy Switches | Toggles | Authenticated | Update privacy prefs | Uncertified backend mutation | `DISABLED_WITH_VALID_REASON` | Disabled with read-only explanation |
| C-61 | `/ajustes/bloqueos` | "Desbloquear" | Buttons | Authenticated | Remove user block | Calls `safety.unblock` | `FUNCTIONAL_KEEP` | Preserved |
| C-62 | `/ajustes/apariencia` | Theme Switch (Claro / Oscuro) | Button / Toggle | Authenticated | Change app theme | Toggles local theme context | `FUNCTIONAL_KEEP` | Preserved |
