# CHACTIVO V2 — ROUTE SURFACE MATRIX
## Gate: V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Scope**: All routes defined in `v2-integration/approved/src/routes`
- **Standard**: V2.0 MVP Surfaces active; deferred V2.1 surfaces fail-closed to `HiddenSurface`.

---

## 1. MVP Active Surfaces (V2.0 Certified)

| Surface Name | Route / Path | Source File | Status | Authentication | Capability Required | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Landing** | `/` | `src/routes/index.tsx` | ACTIVE | Public | None | Hero, presentation, entry to auth |
| **Register** | `/registro` | `src/routes/registro.tsx` | ACTIVE | Public | `auth.register` | Email/password sign-up |
| **Login** | `/ingresar` | `src/routes/ingresar.tsx` | ACTIVE | Public | `auth.login` | Authentication |
| **Email Confirm** | `/confirmar-correo` | `src/routes/confirmar-correo.tsx` | ACTIVE | Public | None | OTP verification notice |
| **Recovery** | `/recuperar` | `src/routes/recuperar.tsx` | ACTIVE | Public | `auth.passwordRecovery` | Password recovery request |
| **Reset Password**| `/restablecer` | `src/routes/restablecer.tsx` | ACTIVE | Public | `auth.passwordReset` | Set new password |
| **Onboarding Intro**| `/incorporacion/bienvenida` | `src/routes/incorporacion/bienvenida.tsx` | ACTIVE | Authenticated | None | Onboarding intro |
| **Age Verification**| `/incorporacion/edad` | `src/routes/incorporacion/edad.tsx` | ACTIVE | Authenticated | `auth.ageCheck` | Legal 18+ check |
| **Norms Acceptance**| `/incorporacion/normas`| `src/routes/incorporacion/normas.tsx` | ACTIVE | Authenticated | `norms.accept` | Mandatory community norms acceptance |
| **Mandatory Photo** | `/incorporacion/foto` | `src/routes/incorporacion/foto.tsx` | ACTIVE | Authenticated | `photo.upload` | Mandatory primary photo upload + blur pipeline |
| **Own Profile** | `/perfil` | `src/routes/_app/perfil.tsx` | ACTIVE | Authenticated | `profile.read` | View profile, link to edit, change primary photo |
| **Public Profile** | `/u/$personId` | `src/routes/_app/u.$personId.tsx` | ACTIVE | Authenticated | `people.read` | View details, block, report |
| **People Directory**| `/personas` | `src/routes/_app/personas.tsx` | ACTIVE | Authenticated | `people.list` | User cards, pagination, quick view drawer |
| **Live Presence** | `/ahora` | `src/routes/_app/ahora.tsx` | ACTIVE | Authenticated | `presence.join` | Live participants + Rooms list (Principal) |
| **Principal Room** | `/chat/salas` | `src/routes/_app/chat/salas/index.tsx` | ACTIVE | Authenticated | `rooms.list` | Room listing, Principal entrypoint |
| **Principal Chat** | `/chat/salas/$slug` | `src/routes/_app/chat/salas/$slug.tsx` | ACTIVE | Authenticated | `chat.postMessage` | Active messaging in Principal room |
| **Terms of Service**| `/terminos` | `src/routes/terminos.tsx` | ACTIVE | Public | None | Legal terms |
| **Privacy Policy** | `/privacidad` | `src/routes/privacidad.tsx` | ACTIVE | Public | None | Legal privacy policy |
| **Community Norms**| `/normas-comunidad` | `src/routes/normas-comunidad.tsx` | ACTIVE | Public | None | Public reference copy of norms |
| **Health Check** | `/api/health` | `src/server.ts` | ACTIVE | Public | None | System liveness probe |
| **Fallback / 404** | `/*` | TanStack Router default | ACTIVE | Public | None | Catch-all redirect to `/` |

---

## 2. Deferred Surfaces (V2.1 Fail-Closed)

All deferred routes render `HiddenSurface` with explanation and primary safe navigation link to `/chat/salas` (Principal room).

| Surface Name | Route / Path | Source File | Status | Render Component | Primary Exit | Secondary Exit |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Private Inbox** | `/chat/privados` | `src/routes/_app/chat/privados/index.tsx` | ISOLATED | `HiddenSurface` | `/chat/salas` | `/` |
| **Private Thread** | `/chat/privados/$threadId` | `src/routes/_app/chat/privados/$threadId.tsx` | ISOLATED | `HiddenSurface` | `/chat/salas` | `/` |
| **Chat Requests** | `/chat/solicitudes` | `src/routes/_app/chat/solicitudes.tsx` | ISOLATED | `HiddenSurface` | `/chat/salas` | `/` |
| **OPIN Feed** | `/opin` | `src/routes/_app/opin.tsx` | ISOLATED | `HiddenSurface` | `/chat/salas` | `/` |
| **OPIN Detail** | `/opin/$postId` | `src/routes/_app/opin.$postId.tsx` | ISOLATED | `HiddenSurface` | `/chat/salas` | `/` |
| **Esencias** | `/esencias` | `src/routes/_app/esencias.tsx` | ISOLATED | `HiddenSurface` | `/chat/salas` | `/` |
| **Soporte** | `/soporte` | `src/routes/_app/soporte.tsx` | ISOLATED | `HiddenSurface` | `/chat/salas` | `/` |
