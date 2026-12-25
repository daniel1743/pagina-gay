# FACTUAL_CLAIMS_LEGAL_MATRIX — RECONCILIACIÓN FACTUAL DE AFIRMACIONES LEGALES
## CHACTIVO V2.0 MVP — GATE V2_OWNER_LEGAL_PACKET_FACTUAL_CORRECTION_R1

Este documento clasifica exhaustivamente cada afirmación jurídica, técnica y operativa que afecta a los Términos de Uso, la Política de Privacidad, las Normas de Comunidad y las superficies públicas de Chactivo V2.0 MVP.

---

## 1. Taxonomía de Estados

- **`TECHNICAL_FACT`**: Hecho técnico empíricamente comprobado y certificado en el código fuente de `v2-integration/approved`.
- **`CURRENT_TECHNICAL_STATE`**: Observación del estado actual del repositorio o dependencias (ej. "no hay SDKs de terceros instalados hoy"), lo cual no equivale por sí solo a un compromiso estatutario eterno.
- **`OWNER_POLICY_COMMITMENT`**: Compromiso institucional o de negocio que solo el Owner puede formalizar y asumir (ej. "nunca venderemos datos", "no habrá publicidad comercial").
- **`DESIRED_POLICY`**: Propuesta o diseño aspiracional que aún requiere desarrollo técnico o configuración backend para ser una realidad operativa (ej. "buffer rodante de 500 mensajes", "purgado automático de fotos retired").
- **`LEGAL_RECOMMENDATION`**: Criterio emitido por asesoría legal cuya suficiencia jurídica debe ser sancionada por el titular o abogado habilitado.

---

## 2. Matriz Obligatoria de Afirmaciones (Esquema Canónico)

| CLAIM | CURRENT_SOURCE | TECHNICALLY_VERIFIED | CURRENTLY_IMPLEMENTED | OWNER_POLICY_REQUIRED | COUNSEL_REVIEW_REQUIRED | PRODUCTION_DEPENDENCY | SAFE_TO_PUBLISH_NOW |
|---|---|---|---|---|---|---|---|
| **1. Correo electrónico como credencial privada** | `auth.users` (GoTrue) | SÍ | SÍ | NO | SÍ (base de tratamiento contractual) | GoTrue en Producción | SÍ (indicando uso de acceso y recuperación) |
| **2. Contraseña cifrada en hash seguro** | GoTrue (bcrypt) | SÍ | SÍ | NO | NO | GoTrue en Producción | SÍ |
| **3. Nombre visible público en sala y tarjetas** | `public.profiles.display_name` | SÍ | SÍ | NO | NO | Postgres RLS | SÍ |
| **4. Ciudad y biografía voluntarias y editables** | `public.profiles.city`, `.bio` | SÍ | SÍ | NO | NO | Postgres RLS | SÍ |
| **5. Foto original protegida en servidor (MVP V2.0)** | Bucket `profile-original`, handler `/api/photo/original` | SÍ | SÍ | SÍ (plazo retención) | SÍ (derecho de imagen) | Service role key en servidor | SÍ (con fórmula acotada al MVP V2.0) |
| **6. Foto original nunca se entrega a otros (eterno)** | V2.1 `reveal.*` en backlog | NO (Reveal está diseñado para V2.1) | NO | SÍ | SÍ | Backlog V2.1 | **NO** (afirmar como dogma eterno; usar texto MVP V2.0) |
| **7. Foto pública en derivado desenfocado** | Bucket `profile-blurred`, handler `/api/photo/blur` | SÍ | SÍ | NO | NO | Worker sharp / derivative | SÍ |
| **8. Control de unicidad de cuenta o deduplicación biométrica** | N/A | **NO** (no existe motor de unicidad) | **NO** | NO | NO | Ninguna | **NO (FALSO - ERRADICADO)** |
| **9. Foto original borrada de inmediato al reemplazar** | `maintenance.ts` (`purgeRetired: false`) | **NO** (`retired` no se purga por defecto) | **NO** | SÍ (aprobar política de purga) | NO | Cron de mantenimiento | **NO** (afirmar como comportamiento actual) |
| **10. Foto original borrada con la cuenta** | `src/routes/_app/perfil.tsx` (Eliminar cuenta = `Pendiente`) | **NO** (flujo no implementado) | **NO** | SÍ (canal manual) | SÍ | Endpoint de baja | **NO** (afirmar como autoservicio) |
| **11. Mensajes en sala `Principal` en tiempo real** | `public.messages`, canal Realtime | SÍ | SÍ | SÍ (política retención) | SÍ (aviso público) | Postgres / Realtime | SÍ (indicando naturaleza pública) |
| **12. Purgado de mensajes a 500 / 7 días** | Hipótesis de diseño | **NO** (no hay limitador en backend) | **NO** | SÍ (sancionar política) | NO | Procedimiento SQL de purga | **NO** (afirmar como hecho actual) |
| **13. Bloqueo mutuo entre usuarios** | RPC `safety_block`, tabla `public.blocks` | SÍ | SÍ | NO | NO | RLS / RPCs activos | SÍ |
| **14. Reporte de seguridad confidencial** | RPC `safety_report`, tabla `public.reports` | SÍ | SÍ | SÍ (plazo custodia) | SÍ (requerimientos judiciales) | RLS / RPCs activos | SÍ |
| **15. Presencia en tiempo real sin retención** | `PresenceControls.tsx` ("activará cuando esté certificado") | **NO** (servicio no certificado) | **NO** | SÍ | NO | Certificación de Presencia | **NO** (afirmar como hecho de producción) |
| **16. Autoservicio de eliminación de cuenta** | UI de perfil (`cursor-not-allowed opacity-60`) | **NO** (etiqueta `Pendiente`) | **NO** | SÍ (definir canal manual) | SÍ | Flujo completo de baja | **NO** (afirmar como autoservicio) |
| **17. Ausencia de trackers comerciales y SDKs de ads** | Inspección de `package.json` y bundles | SÍ (`CURRENT_TECHNICAL_STATE`) | SÍ | SÍ (asumir como política) | NO | Ninguna | SÍ (como estado técnico auditado) |
| **18. Compromiso permanente de no vender datos** | Voluntad del titular | N/A | N/A | SÍ (`OWNER_POLICY_COMMITMENT`) | SÍ | Ninguna | SÍ (requiere firma del Owner) |
| **19. Infraestructura de Storage Supabase / AWS S3** | Configuración de servicios en la nube | PARCIAL (Supabase sí; AWS S3 no documentado) | SÍ | NO | SÍ (`PROVIDER_SUBPROCESSOR_REVIEW_REQUIRED`) | Contrato DPA de Supabase | SOLO SUPABASE CONFIRMADO |
| **20. Aceptación legal de Normas de la Comunidad** | `NORMS_VERSION = NOT_APPROVED` | **NO** (`NORMS_RECORDABLE = false`) | **NO** | SÍ (aprobar OD-L3) | SÍ | MORADO backend persistence | **NO** (afirmar como normas en vigor) |

---

## 3. Síntesis de Acciones Correctoras Inmediatas

1. **Afirmaciones falsas o infundadas retiradas**:
   - Se elimina la mención a "control de unicidad de cuenta" y cualquier insinuación de biometría o deduplicación facial.
   - Se erradica el nombre de bucket `photos-original`, fijando los nombres certificados `profile-original` y `profile-blurred`.
   - Se corrige la denominación de objetos de base de datos: las capabilities `safety.block` y `safety.report` corresponden a las tablas `public.blocks` y `public.reports` a través de sus RPCs asociadas.
2. **Afirmaciones reclasificadas a `DESIRED_POLICY` pendientes de backend**:
   - Purgado de fotos `retired`.
   - Límite de retención de mensajes en sala pública (500 mensajes / 7 días).
   - Autoservicio de baja de cuenta en la web.
3. **Afirmaciones reclasificadas a `OWNER_POLICY_COMMITMENT`**:
   - Política de cero publicidad y no comercialización de bases de datos.
   - Definición de canal de atención para ejercicio de derechos ARCO y bajas manuales.
