# OD-L2 — MATRIZ DE TRATAMIENTO DE DATOS Y PRIVACIDAD — CHACTIVO V2.0 MVP
## RECONCILIACIÓN FACTUAL Y DE GOBERNANZA (R1)

- **Destino Canónico en Producto**: `/legal/privacidad`
- **Estado Actual en Producto (`v2-integration/approved`)**:
  - Panel informativo honesto: *"Texto en preparación... No mostramos borradores como si fueran el texto en vigor."*
  - Ningún texto legal vinculante publicado en caliente.
- **Material Base Existente en Repositorio**: `V2_PRIVACY_POLICY_DRAFT_R1.md`.
- **Criterio Estricto de Alcance**:
  - Esta matriz incluye **exclusivamente** datos tratados por el sustrato real del MVP V2.0.
  - Funciones V2.1 (`privateChat`, `requests`, `reveal`, `opin`, `premium`, `esencias`) se encuentran formalmente clasificadas como `V2.1 / OFF / ISOLATED` y no constituyen tratamientos activos.
- **Regla de Rigor Factual**: No se confunden hechos técnicos comprobados (`TECHNICAL_FACT`), estados técnicos actuales (`CURRENT_TECHNICAL_STATE`), políticas deseadas (`DESIRED_POLICY`), compromisos del titular (`OWNER_POLICY_COMMITMENT`) ni recomendaciones jurídicas (`LEGAL_RECOMMENDATION`).

---

## 1. Correcciones Factuales Obligatorias del Sustrato V2.0

1. **Nombres de Buckets de Storage Verificados**:
   - Bucket original privado: `profile-original` (comprobado en `src/v2/photo-ports.ts` y `src/server/photo/handler.ts`).
   - Bucket derivado desenfocado: `profile-blurred` (comprobado en `src/server/photo/handler.ts`).
   - **Corrección**: Se elimina toda referencia al nombre erróneo o legacy `photos-original`.
2. **Supresión de Afirmación de Unicidad Biométrica**:
   - La certificación Photo demuestra: subida, original privado, derivado desenfocado, estado ready, e invalidación de versión.
   - **Corrección**: Se elimina la frase "control de unicidad de cuenta" y "prevención de duplicidad biométrica". El producto actual no realiza reconocimiento facial ni comparación contra rostros existentes.
3. **Privacidad del Original Acotada al MVP V2.0**:
   - Formulación canónica de producto: *"En el MVP V2.0 la imagen original permanece privada y no forma parte de las superficies públicas del producto."*
   - No se promete como compromiso eterno "nunca se entrega a otros clientes", reconociendo que la capacidad de revelado consentido (`reveal.*`) está concebida para V2.1 pero permanece apagada.
4. **Objetos de Base de Datos Verificados (Reports y Blocks)**:
   - Capacidad `safety.block` → RPC `safety_block` / `safety_unblock` → Tabla real comprobada: `public.blocks` (columnas: `blocker_id`, `blocked_id`).
   - Capacidad `safety.report` → RPC `safety_report` → Tabla real comprobada: `public.reports` (columnas: `id`, `reporter_id`, `target_id`, `target_user_id`, `category`, `status`, `created_at`, `client_mutation_id`).
   - **Corrección**: No transformar nombres de capabilities en nombres de tablas; no existen `safety.reports` ni `safety.blocks`.
5. **Estado Real de Presencia (`presence.*`)**:
   - En `src/components/v2/PresenceControls.tsx`, la interfaz advierte explícitamente: *"La presencia en salas se activará cuando el servicio esté certificado."*
   - Clasificación: `NOT_CERTIFIED_FOR_LEGAL_FACT`. No declarar Supabase Presence ni ausencia de retención histórica como hecho legal de producción cerrado.
6. **Estado Real de Eliminación de Cuenta (`account.delete`)**:
   - En `src/routes/_app/perfil.tsx`, la opción *Eliminar cuenta* figura como `Pendiente` (deshabilitada, sin ruta ni acción vinculada). El código advierte: *"hoy no existe (no hay baja de cuenta, ni flujo, ni plazo)"*.
   - Clasificación: `CURRENT_BEHAVIOR = UNVERIFIED`. El borrado de cuentas no es un autoservicio implementado en el MVP. Requiere definir un canal manual (OD-L4 / OD-L5) y planificar backend en V2.1.
7. **Mensajes en Sala `Principal`**:
   - `CURRENT_IMPLEMENTATION =` Almacenamiento en tabla `public.messages`. La consulta `listMessages` recupera filas donde `deleted_at IS NULL` ordenadas cronológicamente con paginación por cursor.
   - `OWNER_RETENTION_DECISION = REQUIRED`. La sugerencia de 500 mensajes o 7 días es una hipótesis de diseño no implementada.
   - `BACKEND_CHANGE_REQUIRED = YES` (si el Owner decide purga periódica o buffer rodante).
8. **Proveedores y Subprocesadores**:
   - Proveedor de plataforma confirmado: Supabase (Postgres, GoTrue Auth, Storage).
   - Cadena contractual de almacenamiento (ej. AWS S3 subyacente): `PROVIDER_SUBPROCESSOR_REVIEW_REQUIRED`. Debe verificarse con el contrato y DPA de Supabase.

---

## 2. Matriz Obligatoria de Afirmaciones Legales y de Privacidad (MVP V2.0)

| CLAIM | CURRENT_SOURCE | TECHNICALLY_VERIFIED | CURRENTLY_IMPLEMENTED | OWNER_POLICY_REQUIRED | COUNSEL_REVIEW_REQUIRED | PRODUCTION_DEPENDENCY | SAFE_TO_PUBLISH_NOW |
|---|---|---|---|---|---|---|---|
| **Correo electrónico para registro y auth** | `auth.users` / GoTrue | SÍ | SÍ | NO | SÍ (base legal) | Supabase Auth configurado | SÍ (con aviso de privacidad) |
| **Contraseña almacenada en hash irreversible** | GoTrue (bcrypt) | SÍ | SÍ | NO | NO | GoTrue runtime | SÍ |
| **Nombre visible público en salas y perfil** | `public.profiles.display_name` | SÍ | SÍ | NO | NO | Ninguna | SÍ |
| **Ciudad y biografía opcionales** | `public.profiles.city`, `.bio` | SÍ | SÍ | NO | NO | Ninguna | SÍ |
| **Foto original permanece privada en MVP V2.0** | Bucket `profile-original` / Handler servidor | SÍ | SÍ | SÍ (definir retención) | SÍ (derechos de imagen) | Endpoint `/api/photo/original` | SÍ (con la redacción acotada a V2.0) |
| **Foto pública se muestra desenfocada** | Bucket `profile-blurred` / Worker Sharp | SÍ | SÍ | NO | NO | Endpoint `/api/photo/blur` | SÍ |
| **Foto original destruida al cambiar foto** | `maintenance.ts` | NO (`retired` no se purga por defecto) | NO (requiere cron/purge) | SÍ (aprobar política) | NO | Backend maintenance worker | **NO** (afirmar como hecho) |
| **Foto original destruida al eliminar cuenta** | N/A | NO (no hay flujo de baja) | NO | SÍ (aprobar canal) | SÍ | Endpoint de baja | **NO** (afirmar como hecho) |
| **Verificación de unicidad biométrica** | N/A | NO (no existe motor biométrico) | NO | NO | NO | Ninguna | **NO (FALSO - ELIMINADO)** |
| **Mensajes en sala pública `Principal`** | `public.messages` | SÍ | SÍ | SÍ (fijar retención) | SÍ (aviso público) | Postgres / Realtime | SÍ (como chat público) |
| **Mensajes de sala purgados a 500 / 7 días** | N/A | NO (no hay cron de poda) | NO | SÍ (aprobar regla) | NO | Job de limpieza SQL | **NO** (afirmar como hecho) |
| **Bloqueo mutuo entre usuarios** | RPC `safety_block`, tabla `public.blocks` | SÍ | SÍ | NO | NO | RLS / RPCs activos | SÍ |
| **Reporte confidencial de seguridad** | RPC `safety_report`, tabla `public.reports` | SÍ | SÍ | SÍ (plazo archivo) | SÍ (custodia pruebas) | RLS / RPCs activos | SÍ |
| **Presencia en tiempo real sin retención** | `PresenceControls.tsx` | NO (servicio no certificado) | NO (`allowed = false`) | SÍ | NO | Certificación de Presencia | **NO** (afirmar como hecho) |
| **Eliminación de cuenta por autoservicio** | `src/routes/_app/perfil.tsx` | NO (marcado `Pendiente`) | NO | SÍ (definir proceso) | SÍ (plazo borrado) | Flujo completo de baja | **NO** (afirmar como hecho) |
| **Cero SDKs publicitarios en código actual** | Auditoría estática de dependencias | SÍ (`CURRENT_TECHNICAL_STATE`) | SÍ | SÍ (como compromiso) | NO | Ninguna | SÍ (como estado técnico) |
| **Compromiso permanente de no vender datos** | Voluntad corporativa del titular | N/A (`OWNER_POLICY_COMMITMENT`) | N/A | SÍ (compromiso formal) | SÍ (cláusula) | Ninguna | SÍ (tras firma del Owner) |
| **Almacenamiento en Supabase / AWS S3** | Configuración de infraestructura | PARCIAL (`Supabase` sí; subprocesador no auditado) | SÍ | NO | SÍ (DPA / Subprocesadores) | DPA de Supabase | SOLO SUPABASE CONFIRMADO |

---

## 3. Matriz Real de Datos del MVP V2.0 (Datos Estrictamente Tratados)

| CATEGORÍA DE DATO | FINALIDAD TÉCNICA | ALMACENAMIENTO REAL | ESTADO ACTUAL DE RETENCIÓN | CONDICIÓN DE BORRADO ACTUAL | PROVEEDOR CONFIRMADO |
|---|---|---|---|---|---|
| **Correo Electrónico** | Autenticación y recuperación de credenciales. | `auth.users` (GoTrue). | Mientras la cuenta permanezca en la base de datos. | `UNVERIFIED` (No hay flujo de autoservicio; requiere baja manual). | Supabase (Auth). |
| **Contraseña (Hash)** | Verificación criptográfica de acceso. | `auth.users.encrypted_password`. | Mientras la cuenta esté activa. | Asociada al registro de auth. | Supabase (Auth). |
| **Nombre Visible** | Identificación en salas y directorio. | `public.profiles.display_name`. | Mientras el usuario no lo edite en `/perfil`. | Editable por el usuario en cualquier momento. | Supabase (Postgres). |
| **Ciudad / Comuna** | Filtro de descubrimiento voluntario (no GPS). | `public.profiles.city`. | Opcional, editable/eliminable en `/perfil`. | Vaciable en `/perfil`. | Supabase (Postgres). |
| **Biografía** | Presentación personal voluntaria. | `public.profiles.bio`. | Opcional, editable/eliminable en `/perfil`. | Vaciable en `/perfil`. | Supabase (Postgres). |
| **Foto Original** | Generación de desenfoque y prevención de abusos. | Bucket `profile-original`. Privada en servidor en V2.0. | `DECISIÓN PENDIENTE`: Se almacena hasta que se defina política de purga. | No se purga automáticamente al pasar a `retired`. | Supabase (Storage). |
| **Foto Desenfocada** | Representación visual pública en la plataforma. | Bucket `profile-blurred`. Pública para usuarios con sesión. | Vinculada a la versión activa de la foto. | El cliente no la sirve si la versión cambia. | Supabase (Storage / Worker). |
| **Mensajes en Sala Principal** | Conversación pública en tiempo real. | Tabla `public.messages`. | Historial completo persistido en tabla. | `DECISIÓN PENDIENTE`: Sin poda automática actual en backend. | Supabase (Postgres). |
| **Bloqueos de Usuarios** | Inhibición mutua de visibilidad e interacción. | Tabla `public.blocks` vía `safety_block`. | Persistente hasta que el actor llame a `safety_unblock`. | Reversible por el propio usuario en Ajustes. | Supabase (Postgres). |
| **Reportes de Seguridad** | Investigación de faltas y protección de la comunidad. | Tabla `public.reports` vía `safety_report`. | Registro inmutable de moderación con timestamp de servidor. | Confidencial de seguridad; retención según política legal. | Supabase (Postgres). |
| **Declaración 18+ y Políticas** | Validación de elegibilidad para acceder. | `onboarding.requirements` / tokens. | Persistente con la sesión/cuenta. | Ligado al estado de cuenta. | Supabase (Postgres). |

---

## 4. Compromisos del Owner Requeridos para Cerrar OD-L2

1. **Retención de Fotos Originales**:
   - Decidir si las fotos originales de versiones anteriores (`retired`) se purgan tras N días mediante un job de servidor, o si se conservan mientras la cuenta exista.
2. **Retención de Mensajes de la Sala Principal**:
   - Decidir si se instruye a backend implementar una ventana de corte (ej. 500 mensajes o 7 días) o si se declara que los mensajes en sala pública son indefinidos hasta moderación.
3. **Mecanismo Provisional de Ejercicio de Derechos (Baja y Supresión)**:
   - Dado que el botón de baja en `/perfil` está en `Pendiente`, definir un canal operativo (ej. `privacidad@chactivo.com`) donde el usuario pueda solicitar la baja manual de su cuenta y borrado de sus datos mientras se programa el autoservicio en V2.1.
