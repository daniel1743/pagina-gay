# V2_LAUNCH_PUBLIC_COPY_LEGAL_SURFACE_RECON_R1
## Paquete de Reconciliación de Copy Público y Superficies Legales del MVP V2.0

- **Fecha de ejecución**: 2026-11-03
- **Gate**: `V2_LAUNCH_PUBLIC_COPY_LEGAL_SURFACE_RECON_R1`
- **Modo**: `READ_ONLY + CANDIDATE_DIFF_ONLY`
- **Estado de código fuente (`v2-integration/approved`)**: `SOURCE_CHANGED = NO`
- **Veredicto del Gate**: `PUBLIC_COPY_LEGAL_RECON_READY`

---

## 1. Contexto y Objetivos

Tras la certificación de los gates:
1. `V2_LAUNCH_V2_1_ENTRYPOINT_ISOLATION_R1` (`CERTIFIED / FROZEN_100`)
2. `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_R1` (`MVP_NONFUNCTIONAL_CONTROLS_CLEANED / FROZEN_100`)

Este gate realiza una auditoría completa, exhaustiva y read-only sobre todo el copy visible, los claims de producto y las superficies legales públicas en `v2-integration/approved` para garantizar que:
- No se prometan funciones formalmente clasificadas como **V2.1 / OFF** (`privateChat`, `requests`, `reveal`, `opin`, `premium`, `esencias`);
- No se describan capacidades técnicas todavía no certificadas en producción (como múltiples salas temáticas, notificaciones push nativas o recuperación de contraseña);
- No se inventen versiones ni aprobación legal de las Normas de la Comunidad (`<<NORMS_VERSION>>` permanece no aprobada);
- No se modifique código en `v2-integration/approved` (cualquier propuesta se entrega exclusivamente en `PUBLIC_COPY_CANDIDATE.diff`);
- No se altere backend, SQL, migraciones, Photo worker, ni tareas asignadas a CIAN, MORADO, SCOTTX o CLEANIE.

---

## 2. Autoridades y Fuentes de Verdad

- **Profile/People/Safety**: `CERTIFIED_AVAILABLE`
- **Photo QA**: `CERTIFIED_AVAILABLE` (procesamiento en servidor, desenfoque público obligatorio, original privado)
- **Principal QA**: `CERTIFIED_AVAILABLE` (sala única canónica `Principal`, `r11-rooms-20261102.1`)
- **Auth**: `CODE/RUNTIME CLOSED`, configuración de correo/recuperación en producción pendiente
- **Private Chat**: `V2.1 / OFF` (inbox y mensajes directos diferidos)
- **Requests**: `V2.1 / OFF` (solicitudes de contacto diferidas)
- **Reveal**: `V2.1 / OFF` (revelado social diferido)
- **OPIN**: `V2.1 / POST-LAUNCH`
- **Premium**: `V2.1 / OFF`
- **Esencias**: `V2.1 / OFF`
- **Normas de la Comunidad**: `BLOCKED_OWNER_DECISION` (ningún texto legal publicado como vigente)

---

## 3. Contenido del Paquete

| Archivo | Descripción |
|---|---|
| `README.md` | Este documento de síntesis y gobernanza del gate. |
| `PUBLIC_COPY_INVENTORY.md` | Inventario exhaustivo de superficies públicas y copy visible. |
| `LANDING_CLAIMS_MATRIX.md` | Clasificación rigurosa de cada claim visible en la Landing (`src/routes/index.tsx`). |
| `AUTH_ONBOARDING_COPY.md` | Auditoría de login, registro, recuperación e incorporación (pasos 1-4). |
| `PROFILE_PEOPLE_COPY.md` | Verificación de aislamiento en `/perfil`, `/personas` y `/u/$personId`. |
| `PRINCIPAL_COPY.md` | Auditoría de claims sobre la sala `Principal` vs múltiples salas. |
| `PHOTO_COPY.md` | Verificación de copy sobre la foto obligatoria, original privado y desenfoque. |
| `LEGAL_SURFACE_MATRIX.md` | Auditoría de `/legal/terminos`, `/legal/privacidad`, `/legal/normas` y `/legal/seguridad`. |
| `SETTINGS_LINK_CHECK.md` | Auditoría de rutas, enlaces y honestidad técnica en Ajustes. |
| `UNSUPPORTED_CLAIMS.md` | Registro de afirmaciones detectadas que exceden el MVP V2.0 certificado. |
| `OWNER_LEGAL_DECISIONS_REQUIRED.md` | Decisiones legales formales pendientes del Owner previas a producción. |
| `PUBLIC_COPY_CANDIDATE.diff` | Candidate diff unificado con las correcciones de copy recomendadas. |
| `STATUS.json` | Resumen estructurado en JSON de la auditoría y estado del gate. |
| `SHA256SUMS.txt` | Sumas de verificación criptográfica de todos los archivos del paquete. |
