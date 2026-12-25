# V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_R1

**Rol:** `AGENTE_2_MORADO` · `SUPABASE_AUTH_BACKEND_ARCHITECTURE`
**Modo:** `OFFLINE_DESIGN_ONLY`
**Fecha:** 2026-10-30
**Autoridad de entrada:** `identity_provider: SUPABASE` · `legacy_user_strategy: RE_REGISTER` · `password_migration: FORBIDDEN`
**Congelado (no se toca):** `STAGE1_R5` · `ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT` · `EXISTING_QA_CAPABILITY_CLASSIFICATIONS` · `CERTIFIED_PHOTO_READ_PATHS`
**Prohibiciones mantenidas:** `production_mutation`, `qa_mutation`, `sql_execution`, `auth_user_creation`, `auth_user_update`, `env_change`, `vercel_change`, `storage_change`, `deploy`, `git_add`, `commit`, `push`, `modify_approved`, `capability_promotion`, `migrate_legacy_users`, `adopt_existing_supabase_users`.

---

## §0 Alcance, método y límites

Este gate **diseña** el candidato mínimo para que Production V2 use Supabase como autoridad de identidad. No lo construye, no lo aplica, no lo despliega. Todo artefacto descrito aquí es **diseño**, no SQL ejecutable ni parche.

**Evidencia usada (sólo lectura, ya existente o leída de disco):**

| Fuente | Qué aporta |
|---|---|
| `V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1.md` (§1–§8) | Estado medido de Production y QA: tablas, RPCs, buckets, usuarios, proveedor efectivo |
| `report.json` (scratch `identity-recon-r1`, 2026-10-30T02:56Z) | Conteos crudos de ambos proyectos |
| `v2-integration/approved/src/v2/runtime.tsx` | Composición real: `gatePorts(attachPhotoRuntimePorts(attachAuthSessionPorts(createUnavailablePorts())))` |
| `v2-integration/approved/src/v2/auth/auth-ports.ts` | 4 operaciones cableadas: `auth.getState/signIn/signUp/signOut` |
| `v2-integration/approved/src/v2/auth/supabase-auth-session.ts` | Endpoints GoTrue, metadatos de signup, mapa de errores, proyección de `AuthSession` |
| `v2-integration/approved/src/v2/photo-ports.ts` | Sólo `photo.readBlurred` / `photo.readOriginal` |
| `src/contracts/capabilities.json` | 102 features: 2 `CERTIFIED_AVAILABLE`, 53 `AVAILABLE_AFTER_BOUNDED_FIX`, 32 `NOT_IMPLEMENTED_YET`, 15 `NOT_NEEDED_V2`; `catalogGate: CLOSED_AF2_OWNER_CAPTURE_2026-10-20T21:39:55Z` |
| `src/contracts/models.ts` | `AuthSession`, `OnboardingState`, `OwnProfileVM`, `ProfileVM` |
| `V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_PACKET_R1.sql` | Sustrato medido de QA: `is_eligible`, `onboarding_*`, severidad de grants, columnas de `profiles` |
| `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql` | Máquina de estados de foto y funciones `photo_*` |
| `supabase/migrations/202608270001_identity_profiles.sql` | Esquema V1 de `profiles` y `handle_new_user_profile()` |
| `CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md` | Frontera legacy: 53/345 módulos, sin doble escritura |
| `CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md` | Recursión RLS confirmada, hotfix no aplicado |
| `V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1.md` | R-02, R-03, R-04, R-04A |
| `AI_VERCEL_ENV_CLEANUP_REPORT.md`, `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md` | Alcance real de variables y ausencia de proyecto Vercel para V2 |

**Límites declarados (no son hallazgos nuevos, son huecos de canal):**

1. **Sin canal DDL de Production** (`SUPABASE_ACCESS_TOKEN` y `PGPASSWORD` ausentes) ⇒ índices, claves foráneas, políticas RLS y `pg_policies` reales de Production son **UNKNOWN**. Todo el §3 en esas categorías es *target diseñado*, no diff medido.
2. **Sin ejecución SQL** en este gate ⇒ no se valida ningún DDL contra un Postgres desechable. La mecánica de validación existe (`chactivo-sql-validacion-local-desechable`) y se aplicará en el gate de construcción, no aquí.
3. **No se consultó Firebase** ⇒ el universo legacy sigue siendo **UNKNOWN** (recuento de identidades, premium, suscriptores).
4. **Probe de Production denegado** en el gate anterior (clasificador de permisos, «Production Reads») ⇒ no se obtuvo el número exacto de filas por tabla. No se reintentó.
5. `NEVER_PRINT_SECRET_VALUES`: en este documento toda clave aparece como **presente/ausente**, nunca con valor, longitud ni prefijo.

**Hallazgo estructural que ordena todo el diseño (medido, no supuesto):** en V2 **no existe selector de proveedor de identidad**. `grep -rn "VITE_AUTH_PROVIDER" v2-integration/approved/src/` = **0 coincidencias**. El adaptador de sesión se instancia incondicionalmente en `runtime.tsx:23` y se compone **por debajo** de `gatePorts`. Por tanto el «switch de proveedor» del frontend **no es una variable de entorno**: es (a) qué build se sirve y (b) qué certifica `capabilities.json`. Consecuencia directa para §10: **no hay interruptor que revertir**; el rollback es de despliegue, no de configuración.

**Segundo hallazgo estructural:** el adaptador de sesión **nunca produce `eligible`**. `supabase-auth-session.ts:204` devuelve `{ status: 'bootstrap', ownProfileId: userId, onboarding: null }` y `:206` devuelve `signed_out|error`. `onboarding` es literalmente `null` siempre. Es decir: aun con backend perfecto, montar identidad deja al usuario en `bootstrap`; la elegibilidad exige `is_eligible` + `onboarding_get_state`, y **no hay adaptador cliente para `onboarding.*` ni `profile.*`** (los únicos adaptadores existentes son `auth-ports.ts` con 4 operaciones y `photo-ports.ts` con 2 lecturas). El corte de identidad **no se sostiene sólo con backend**.

---

## §1 CURRENT_TO_TARGET

Quince áreas obligatorias. `CURRENT` = hoy, `TARGET REQUIRED` = estado mínimo del candidato. La columna `capa` indica dónde falta trabajo: **B** backend, **C** cliente (`approved/`, fuera de este gate), **I** infra/config, **P** producto/decisión.

| # | Área | CURRENT PRODUCTION | TARGET REQUIRED | Falta | capa |
|---|---|---|---|---|---|
| 1 | `auth_provider_selection` | V1: `src/config/authProvider.js` → default `firebase`, único selector `VITE_AUTH_PROVIDER` (ausente en `.env`, `.env.local`, `.env.example` y Vercel). V2: **no hay selector**; `runtime.tsx:23` instancia el adaptador Supabase siempre. | V2 servido en Production con el adaptador Supabase como única identidad; V1 sigue `firebase` hasta su propio corte. No se introduce selector en V2. | **Nuevo por diseño** (no es variable) | C/P |
| 2 | `supabase_client_mount` | Proyecto `uvgg…` con GoTrue vivo (health 200, `disable_signup:false`, 26 proveedores externos, **0 habilitados**), pero `supabaseAuthMounted: NO` y V2 no se sirve. | Cliente montado en el build servido: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` resueltos por `runtime-environment-v1` (Producción **por ausencia** de `RUNTIME_TARGET`). | Existe el código; falta despliegue y sustrato | I |
| 3 | `session_restore` | Access token en memoria; refresh token en `sessionStorage` (`session-vault`); restauración diferida al primer `auth.getState` (`autoConnect:false`); renovación con margen 60 s, mínimo 5 s, *single-flight*. | Igual. Sin cambio de transporte. | Nada de código | — |
| 4 | `signup` | Ninguno (V1 usa Firebase). Cliente listo: `POST /auth/v1/signup` con cuerpo `{email, password, data:{display_name}}` (`supabase-auth-session.ts:411`); si no vuelve `access_token` ⇒ `confirmationRequired:true`; contraseña débil/duplicado → `INVALID_INPUT`; rate limit → `RATE_LIMITED` (reintentable). | Signup real con `mailer_autoconfirm:false` ⇒ correo de confirmación **entregable** y callback autorizado. Fila de `profiles` creada de forma **server-side determinista**. | B (SMTP/allowlist/trigger) + P | B/I |
| 5 | `signin` | Ninguno. Cliente listo: `POST /auth/v1/token?grant_type=password` (`:387`). | Igual + `email_not_confirmed` → `NOT_CONFIRMED` (ya mapeado). | Nada de cliente | — |
| 6 | `signout` | Ninguno. Cliente listo: `POST /auth/v1/logout` con bearer (`:431`). | Igual. | Nada | — |
| 7 | `refresh` | Ninguno. Cliente listo: `POST /auth/v1/token?grant_type=refresh_token` (`:293`, `:345`); rechaza tokens cuyo `role ≠ authenticated` o `sub ≠ user.id` (`decodeSessionTokens`). | Igual. | Nada | — |
| 8 | `onboarding` | 3 capacidades `NOT_IMPLEMENTED_YET` (`onboarding.getState`, `acceptPolicyAge`, `complete`). Sin adaptador cliente. En QA existen las funciones y las tablas. | `OnboardingState` real: etapas `auth_confirmation → blocked → age_policy → photo/processing → complete`, con `requirements[].key` ∈ {`auth_confirmation`,`age`,`policy`,`photo`}. | B (funciones) **+ C (adaptador)** | B/C |
| 9 | `profile` | `profile.getOwn/get/updateOwn` = `AVAILABLE_AFTER_BOUNDED_FIX`; sin adaptador cliente. `profiles` de Production **no tiene** `bio`, `city`, `access_restricted`, `age_rule_version`. | `OwnProfileVM` servible: columnas presentes, RLS por `auth.uid()`, adaptador cliente. | B + C | B/C |
| 10 | `mandatory_photo` | `photo.readBlurred/readOriginal` = **CERTIFIED_AVAILABLE** (congelado); el resto `NOT_IMPLEMENTED_YET`. Sin buckets `profile-blurred`/`profile-original` en Production. `onboarding` exige `profile_photo_versions.state='ready'` para satisfacer `photo`. | Cadena completa: upload → `photo_activate` (`processing`) → productor que escuche `pg_notify('photo_processing')` → `photo_set_derivative` (`ready`). Sin ella **ninguna cuenta nueva llega a `eligible`**. | B (R-02) + C (upload/activate) + I (buckets, secreto de servidor) | B/C/I |
| 11 | `requests` | `requests.*` 4 operaciones bloqueadas por identidad; en Production sólo existe el modelo V1 (`private_requests`, RPCs `send_private_request`/`respond_private_request`). Sin adaptador cliente. | `requests_send/list/respond/cancel` + `requests_vm` (estado final de QA, no el de V1). | B + C | B/C |
| 12 | `private_chat` | Production sigue roto por recursión RLS en `is_conversation_member` (hotfix **no aplicado**, `CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL`). Sin adaptador cliente. | `private_chat_send/get_messages/mark_read/mark_delivered` + `private_message_vm` con RLS no recursiva. | B (gate separado) + C | B/C |
| 13 | `rooms` | `rooms.send` bloqueado por identidad; `rooms` existe en ambos proyectos. Sin adaptador cliente. | `rooms.send` autenticado, autoría derivada del token (nunca del cliente). | B + C | B/C |
| 14 | `presence` | `presence.*` 3 operaciones bloqueadas; QA tiene `presence_leases` + `presence_join/leave/heartbeat`; Production no. Sin adaptador cliente. | Presencia «en línea visible» únicamente (contrato R1). No clasifica participantes. | B + C | B/C |
| 15 | `notifications` | `notifications.*` 5 bloqueadas; RPCs de contador/lectura **sí existen** en Production (V1), pero el contrato V2 exige sesión y taxonomía de 21 eventos. Sin adaptador cliente. | Motor único de 21 eventos/8 categorías; `notification_emit` existente se reutiliza, la taxonomía no se duplica. | B + C | B/C |

> **Lectura de la tabla:** de 15 áreas, **1** (restauración de sesión) ya está completa; **4** (signin/signout/refresh/selector) no necesitan backend nuevo; **1** (mount) es despliegue; **9** necesitan backend **y** adaptador cliente nuevo. El corte de identidad, por sí solo, no enciende ninguna capacidad de producto: sólo convierte `BACKEND_NOT_READY` en «sesión válida sin elegibilidad».

---

## §2 ENVIRONMENT_CANDIDATE

Sin valores. `browser_safe` = puede viajar al bundle; `required_for_cutover` = imprescindible para que el corte funcione, no para que «compile».

| # | Variable / ajuste | Estado actual | Estado requerido | Público / Secreto | Browser-safe | Requerida para el corte |
|---|---|---|---|---|---|---|
| E1 | `VITE_SUPABASE_URL` | Presente en `.env` (`uvgg…`) y en Vercel | Igual | Público | Sí | **Sí** |
| E2 | `VITE_SUPABASE_ANON_KEY` | Presente en `.env` y Vercel (`role:anon`, `ref` correcto) | Igual | Público por diseño | Sí | **Sí** |
| E3 | `VITE_RUNTIME_TARGET` | **Ausente** | **Debe seguir ausente** en Production | Público | Sí | Sí (como ausencia: es la llave que evita que QA se resuelva) |
| E4 | `VITE_QA_ALLOWED_REF` | **Ausente** | **Debe seguir ausente** | Público | Sí | Sí (como ausencia) |
| E5 | `SUPABASE_SERVICE_ROLE_KEY` | Presente en `.env.local`; **ausente del alcance de Vercel** | Presente en el runtime de servidor | **Secreto** | **No** | **Sí** — sin él `/api/photo/*` responde `service_role_key_missing` |
| E6 | `SUPABASE_URL` / `SUPABASE_ANON_KEY` (alias de servidor) | Ausentes | Opcionales (la ruta acepta `VITE_*` como respaldo) | Público | No aplica | No |
| E7 | `VITE_AUTH_PROVIDER` | Ausente | **No se introduce en V2** (0 lectores). En V1 sigue siendo el único selector y **no se toca** | Público | Sí | No — usarla sería medio-migrar V1 |
| E8 | `VITE_USE_SUPABASE_AUTH`, `VITE_SUPABASE_AUTH_BRIDGE_ENABLED`, `VITE_CHACTIVO_IDENTITY_SOURCE` | Declaradas en `.env` / `.env.local` | **Sin lectores** (grep 0). Se dejan como están; no se «activan» | Público | Sí | No — activar una bandera muerta no cambia nada y confunde el rollback |
| E9 | `RUNTIME_TARGET`, `QA_ALLOWED_REF` (sin prefijo) | Presentes sólo en `.env.qa-temp.local` | Nunca en Production | Público | No | No |
| E10 | `VAPID_PRIVATE_KEY` | Secreto de servidor declarado, sin uso (push = manifiesto) | Sin cambio | Secreto | No | No (fuera de identidad) |
| E11 | `VITE_PUBLIC_INDEXABLE` | — | Sólo en release verificada | Público | Sí | No (SEO, no identidad) |
| E12 | Variables Firebase (`VITE_FIREBASE_*`) | Presentes | **Se conservan** mientras V1 viva | Público | Sí | No, pero **no se retiran** en el corte |
| C1 | **SMTP del proyecto Supabase** | **UNKNOWN** (sólo se midió `mailer_autoconfirm:false`) | SMTP propio con entrega verificada, o auto-confirmar con decisión explícita | Secreto (proyecto) | No | **Sí** — con `RE_REGISTER` y confirmación obligatoria, sin correo no hay cuentas |
| C2 | **Site URL + allowlist de callbacks** | `callbackAllowlistConfigured:false`; rutas declaradas `/auth/callback` y `/restablecer` | Ambas URLs autorizadas en Auth del proyecto | Config de proyecto | No | **Sí** para confirmación y recuperación |
| C3 | **Rate limits de Auth** | UNKNOWN | Medidos; el cliente ya mapea `RATE_LIMITED` como reintentable | Config | No | Recomendado |
| C4 | **`disable_signup`** | `false` | `false` | Config | No | Sí |

**Nota de drift (medido, no nuevo):** `environment-manifest.json` declara `VITE_SUPABASE_ANON_KEY.provided:false` mientras Vercel la provee. El manifiesto es documentación del contrato; el valor real manda. Se corrige en el gate de construcción, no aquí.

**Nota de alcance:** E5 no es «añadir una variable»: es el primer secreto privilegiado que el runtime de V2 en Production necesitaría. Va emparejado con E1/E2 para que `isValidServiceRoleKey` verifique que el `ref` del secreto coincide con el de la URL (ya implementado).

---

## §3 BACKEND_PROMOTION_DIFF

**Regla aplicada:** no se copia QA. Se parte del **estado final certificado** y se deriva el mínimo que la identidad + el embudo de elegibilidad necesitan. Lo que QA tiene por ser banco de pruebas (`baul_cards`, fixtures, verificadores) queda fuera del candidato.

### §3.1 Clasificación por categoría

| Categoría | QA (medido) | Production (medido/derivado) | Clasificación del delta |
|---|---|---|---|
| **tables** | 23 | 31 | 10 QA-only: 7 `PRODUCTION_CANDIDATE` (`onboarding_completions`, `onboarding_policy_receipts`, `platform_settings`, `product_rules`, `profile_photo_versions`, `photo_reveal_events` —condicionado a R-02—, `photo_reveal_requests`), 1 `PRODUCTION_CANDIDATE` diferible (`presence_leases`, `CAN_FOLLOW_AFTER_IDENTITY_CUTOVER`), 1 `BLOCKED` (`baul_cards` = Esencias), 1 con **mapeo pendiente** (`profile_privacy` vs la `profile_private_settings` de V1: no se copia, se decide equivalencia) |
| **columns** | — | V1 `profiles` sin `bio`, `city`, `access_restricted`, `age_rule_version` | Todo el delta es `PRODUCTION_CANDIDATE` (4 columnas). `access_restricted`/`age_rule_version` son **lectura obligatoria** de `is_eligible` ⇒ bloquean elegibilidad de todo el mundo |
| **indexes** | UNKNOWN | UNKNOWN | **UNKNOWN** — sin canal DDL. El candidato debe declarar: único parcial de `private_requests` vigente, `profile_photo_versions (profile_id, state)`, `photo_reveal_events (profile_id, created_at)`, `onboarding_completions (profile_id, policy_version)`. Se miden en `production_diff_validation` |
| **foreign_keys** | Parcial (QA declara FKs) | UNKNOWN | **UNKNOWN** salvo dos confirmadas que **bloquean** el borrado de cuenta (`AMD-13`, ver §8). El candidato las reproduce tal cual; se miden en preflight |
| **rls** | On en tablas de dominio | UNKNOWN (RLS de Production no medible) | `PRODUCTION_CANDIDATE` — la postura de QA es *authenticated-only*: 41 `revoke … from public, anon`, **0 grants a `anon`**. Se adopta como baseline, no se hereda por copia |
| **policies** | UNKNOWN (texto) | UNKNOWN | **UNKNOWN** — diseñadas por tabla del candidato, nunca copiadas. Requisito duro: ninguna política puede llamar una función `SECURITY INVOKER` que lea la misma tabla que protege (causa de la recursión, §6) |
| **grants** | 41 revokes, 0 a `anon`; funciones sólo a `authenticated, service_role` | Production concede a `anon` al menos `profiles` (3 filas legibles) | **Contradicción real**: el sustrato V2 **rompe** la lectura anónima de la que depende el V1 público. Se clasifica `COUNSEL_DEPENDENT`/`PRODUCT_DECISION` (§12), no se resuelve aquí |
| **functions** | 53 | 25 (9 comunes; 16 sólo prod) | 44 sólo-QA. Del estado final: **8** son `PRODUCTION_CANDIDATE` de identidad (`app_get_rules`, `current_policy_version`, `current_age_rule_version`, `is_eligible`, `onboarding_requirement_state`, `onboarding_get_state`, `onboarding_accept_policy_age`, `onboarding_complete`), **16** `photo_*` (14 de dominio + 2 proyecciones VM) son `PRODUCTION_CANDIDATE` condicionadas a R-02, **15** de dominio (`requests_*` 5, `safety_*` 6, `person_card`, `presence_*` 3) son `CAN_FOLLOW_AFTER_IDENTITY_CUTOVER`, **5** de chat privado (`private_chat_*` 4 + `private_message_vm`) son `PRODUCTION_CANDIDATE` con gate propio por C-08. Las 25 de Production **no se retiran** en el corte |
| **triggers** | `handle_new_user_profile()` en V1 (y en QA: **UNKNOWN**, el paquete no lo redefine) | Trigger vivo en Production | `PRODUCTION_CANDIDATE` **con corrección obligatoria**: ver §3.2 |
| **buckets** | 5 (`card-media`, `chat-private`, `chat-public`, `profile-blurred`, `profile-original`) | 1 (`user-media`) | `PRODUCTION_CANDIDATE`: sólo `profile-blurred` + `profile-original` para el embudo. `card-media` **BLOCKED** (Esencias), `chat-*` `CAN_FOLLOW_AFTER_IDENTITY_CUTOVER` |
| **storage_policies** | UNKNOWN (texto) | UNKNOWN | **UNKNOWN** — se diseñan: escritura sólo `service_role` (el cliente nunca escribe directo; sólo lee por `/api/photo/*`) |
| **realtime** | UNKNOWN (publicación) | UNKNOWN | **UNKNOWN**. `realtime.*` = 8 operaciones `AVAILABLE_AFTER_BOUNDED_FIX`; `streamForOperation` sólo abre `photo.listRevealRequests`. El corte de identidad **no** enciende realtime |

### §3.2 Trigger de registro: el hueco que hace fallar el alta

Medido en las dos capas:

- **Cliente** (`supabase-auth-session.ts:411`): el signup envía `{ email, password, data: { display_name } }` — **no envía `username`**.
- **Backend V1** (`202608270001_identity_profiles.sql`): `handle_new_user_profile()` inserta en `profiles` leyendo `new.raw_user_meta_data->>'username'`, `>'display_name'`, `>'profile_role'`, `email`, `is_anonymous`.

Efectos:

1. `display_name` llega; **`username` no** ⇒ cae al `coalesce` → `'Usuario_' || left(replace(new.id::text,'-',''), 8)`. La fila nace con un nombre técnico. `is_eligible` exige `length(username) ≥ 2` y `length(display_name) ≥ 2`: **pasa** (16 y ≥2), no rompe elegibilidad, pero el primer contacto con el perfil es feo y el username no es elegible por el usuario sin `profile.updateOwn` (que hoy no tiene adaptador).
2. `profile_role` tampoco llega ⇒ nace con el default del trigger, nunca `staff`. **Correcto** (no escalada), pero implica que el alta de staff es una operación separada, no un metadato de signup.
3. En **QA** el trigger no está redefinido por el paquete y su existencia real es **UNKNOWN** ⇒ no se puede afirmar que QA cree `profiles` al registrar. Es exactamente el tipo de suposición que hunde un corte.
4. Si el trigger no existe en el destino, `profiles` queda vacía, `is_eligible` devuelve `false` por perfil inexistente y **toda** alta se queda en `blocked` sin error visible.

**Diseño del candidato (no implementado):** el alta deja de depender de metadatos de usuario. Se sustituye el contrato del trigger por una **RPC idempotente de bootstrap** invocada por el primer `auth.getState` autenticado (`profiles_bootstrap`), que crea la fila desde el token (`auth.uid()`) y no desde `raw_user_meta_data`. El trigger queda como red de seguridad, sin `username` derivado de metadatos. Esto es diseño; el DDL se escribe y valida en el gate de construcción.

### §3.3 Paquete mínimo del candidato — 8 artefactos

| ID | Artefacto | Contenido (diseño) | Clase | Depende de |
|---|---|---|---|---|
| **A1** | `profiles` column completion | `bio`, `city`, `access_restricted` (default `false`, NOT NULL), `age_rule_version` | PRODUCTION_CANDIDATE | — |
| **A2** | Registro determinista | `profiles_bootstrap()` idempotente + revisión del trigger `handle_new_user_profile` (sin `username` desde metadatos) | PRODUCTION_CANDIDATE | A1 |
| **A3** | Sustrato de onboarding | `onboarding_completions`, `onboarding_policy_receipts` | PRODUCTION_CANDIDATE | A1 |
| **A4** | Sustrato de reglas | `platform_settings`, `product_rules` + semilla de las versiones vigentes de política y edad | PRODUCTION_CANDIDATE | — |
| **A5** | Reglas + elegibilidad | `app_get_rules`, `current_policy_version`, `current_age_rule_version`, `is_eligible`, `onboarding_requirement_state`, `onboarding_get_state`, `onboarding_accept_policy_age`, `onboarding_complete` | PRODUCTION_CANDIDATE | A1, A3, A4 |
| **A6** | Sustrato de foto | `profile_photo_versions`, `photo_reveal_events`, `photo_reveal_requests`; buckets `profile-blurred`, `profile-original`; políticas de storage (escritura `service_role`) | PRODUCTION_CANDIDATE (condicionado a R-02) | A1 |
| **A7** | Runtime de foto | las 16 funciones `photo_*` del estado final — 14 de dominio (`begin_upload`, `activate`, `set_derivative`, `get_operation`, `cancel`, `fail`, `rules`, `get_rules`, `request_reveal`, `list_reveal_requests`, `respond_reveal`, `cancel_reveal`, `revoke_reveal`, `authorize_original`) + 2 proyecciones (`photo_operation_vm`, `photo_reveal_vm`) | PRODUCTION_CANDIDATE (condicionado a R-02) | A6 |
| **A8** | Grants, RLS y rollback verificado | Baseline *authenticated-only* para las tablas de A1–A6 (revoke a `public, anon`; grant a `authenticated, service_role`), políticas por tabla, y el script de reversión probado en espejo | PRODUCTION_CANDIDATE | A1–A7 |

**Fuera del candidato, explícitamente:** `baul_cards` (Esencias, propuesta no canónica) = `SUPERSEDED`; `presence_leases`/`presence_*` = `CAN_FOLLOW_AFTER_IDENTITY_CUTOVER`; `card-media` = `BLOCKED`; los 16 RPCs V1-only y las 18 tablas V1-only **no** son `SUPERSEDED`: se conservan intactos (V1 vive). Las 36 identidades de QA (usuarios) y sus fixtures = `TEST_FIXTURE`, no viajan.

**Matiz de A7:** el paquete incluye la cascada de reveal entera porque es un solo dominio y partirla después duplicaría DDL; eso **no** promociona ninguna capacidad de reveal. `N-05` sigue siendo `CAN_FOLLOW`: las funciones pueden existir antes de que su capacidad se certifique.

> **`PRODUCTION_CANDIDATE_ARTIFACTS = 8`** (A1–A8). De ellos, 2 (A6, A7) quedan condicionados por R-02 y no pueden declararse «listos» hasta que exista el productor de foto.

---

## §4 EXISTING_SUPABASE_AUTH_USERS

**Hecho:** el proyecto Supabase de Production tiene **4 usuarios** en `auth.users` (medido 2026-10-30; eran 1 el 2026-10-20). El cliente V2 no los usa: `supabaseAuthMounted: NO` y V1 autentica con Firebase.

**Clasificación:** `PREEXISTING_UNKNOWN` para los 4. No hay evidencia suficiente para distinguir `TEST_LEGACY` de otra cosa: no se leyó su contenido (sólo el recuento), no consta propietario, no consta fecha de alta por usuario, y `profiles` de Production tiene 4 filas — coincidencia **no verificada** como correspondencia uno-a-uno (`profileIdEqualsAuthUid: true` en el esquema, pero el conteo no prueba emparejamiento).

**Reglas aplicadas (verbatim del gate):**

| Regla | Cumplimiento |
|---|---|
| `DO_NOT_DELETE` | 0 usuarios borrados |
| `DO_NOT_MIGRATE` | 0 usuarios migrados |
| `DO_NOT_ASSUME_OWNER` | Ninguno se atribuye al owner; sin evidencia no hay atribución |
| `DO_NOT_USE_FOR_QA` | No se usan como identidad de pruebas; QA usa `lbabocn…` |
| Sin evidencia suficiente ⇒ `UNKNOWN` | Los 4 = `UNKNOWN` |

**Riesgo de colisión con `RE_REGISTER` (concreto y medible en código):** si un usuario legacy intenta re-registrarse con un email que ya ocupa uno de los 4, GoTrue responde `user_already_exists`, y `mapAuthFailure` lo traduce a **`INVALID_INPUT`** (`supabase-auth-session.ts`), indistinguible de «contraseña débil» o «email inválido». El usuario no recibe ninguna señal de qué pasó y no hay soporte en el contrato para «esta cuenta ya existe con otra identidad». Esto **no** se resuelve en este gate; requiere decisión de owner (§12, O-01).

**No adoptar:** no se diseña ni se propone adoptar esas cuentas (prohibido). El candidato asume que son **inalcanzables por diseño** y que toda identidad V2 nace de un alta nueva.

---

## §5 LEGACY_FIREBASE_BOUNDARY

La frontera ya está auditada (`CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md`): 53/345 archivos importan Firebase, 42 son módulos duales, **no hay doble escritura** (ramas excluyentes), `signInAnonymously` para invitados, y `user_migration_map` + `auth_identity_links` existen **sin lector ni escritor** en `src/`.

| Dominio legacy | Estado | Qué pasa en el corte | Riesgo |
|---|---|---|---|
| **Identidades Firebase Auth** | Vivas, autoridad actual de V1 | **Se congelan**: no se migran (prohibido), no se consultan, no se traducen | `RE_REGISTER` obliga a cada usuario a crear cuenta nueva. La contraseña **no** viaja (prohibido). El histórico de identidad queda huérfano de credencial |
| **Suscriptores históricos / premium** | UNKNOWN (sin consulta a Firebase) | Fuera del corte; `users` (tabla V1 de Production) es la referencia visible | Si `is_premium` vive en `profiles`, un re-registro **pierde** el flag: el alta no lo recibe y no hay regla de acarreo |
| **OPIN legacy** | Corpus en Firebase (~261–262 docs), tablas `opin_*` en Production | Fuera del corte. La autoría histórica es anónima por decisión (`chactivo-opin-legacy-esencias-spec-r1`) | Un autor histórico no puede autenticarse: `opin.reply` y las 9 mutaciones quedan bloqueadas por identidad, no por datos |
| **Datos de identidad antiguos** | `user_migration_map`, `auth_identity_links` (esquema sin uso) | **No se activan.** Se documentan como «capacidad diseñada y no habilitada» | Activarlas sería exactamente la convivencia Firebase/Supabase que el gate prohíbe |
| **Dependencias SEO del frontend** | Worker real con 9 URLs y 46 reglas verificado en preview | No se toca: el corte es de identidad, no de rutas | Si el build de V2 se sirve con otro dominio, las reglas SEO deben re-verificarse (P-07) |

**Regla de convivencia (prohibición del gate):** no se crea convivencia de identidad Firebase/Supabase. El diseño no incluye token-exchange, ni bridge, ni `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` (que además no tiene lector). Mientras V1 se sirva, V1 usa Firebase **y sólo Firebase**; cuando se sirva V2, V2 usa Supabase **y sólo Supabase**. El corte es de despliegue, no de convivencia.

---

## §6 PRIVATE_CHAT_RLS_RECURSION

| Campo exigido | Contenido |
|---|---|
| `evidence_reference` | `CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md`; `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json` (`RLS recursion P0 CONFIRMED`); `V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1.md` |
| `affected_flow` | Chat privado autenticado: `conversations` ↔ `conversation_members` ↔ `messages`. La política de una tabla consulta `is_conversation_member`, que es `SECURITY INVOKER` y a su vez lee `conversation_members` ⇒ recursión infinita en cuanto el rol es `authenticated` |
| `existing_hotfix_status` | **Autorizado y NO aplicado**: `CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL`. Prueba del estado: `anon ⇒ 200 false` (comportamiento viejo). Sin canal DDL, el hotfix no puede aplicarse desde aquí |
| `separate_gate_required` | **`YES`** — se resuelve en su propio gate de DDL, no en el de identidad |

**Por qué es precondición del corte y no un tema de chat:** hoy Production no tiene usuarios autenticados en Supabase, así que la recursión está **latente**. En el momento en que exista una sesión `authenticated`, la primera lectura de conversaciones dispara la recursión y, según cómo PostgREST la propague, convierte un flujo bloqueado (feature apagada) en un **error de servidor**. Un corte de identidad que encienda sesiones sin cerrar esto cambia «no disponible» por «roto», que es peor de cara a un usuario nuevo.

**Alcance de diseño (sin implementar):** la corrección es de la función/políticas de `is_conversation_member` (marcarla `SECURITY DEFINER` con `search_path` fijado, o invertir la dirección de la política), no del modelo. `A8` incluye la política **diseñada** para no repetir el patrón; el hotfix de las tablas V1 existentes va por su gate.

---

## §7 PHOTO_AND_STORAGE

**Prohibiciones del gate respetadas:** no se crean buckets, no se cambian políticas, no se promueve ningún procesador de foto no certificado.

### §7.1 REQUIRED_BEFORE_CUTOVER

| # | Requisito | Por qué es del corte y no «después» | Estado |
|---|---|---|---|
| F1 | Buckets `profile-blurred` y `profile-original` | `photo.readBlurred`/`readOriginal` están **CERTIFIED_AVAILABLE** y su evidencia apunta a QA; en Production sólo existe `user-media` ⇒ la ruta firmaría objetos inexistentes | Ausentes |
| F2 | Runtime de subida y activación en el cliente | Sin `photo.beginUpload/upload/activate`, ninguna cuenta nueva satisface el requisito `photo` y **ninguna llega a `eligible`**. Hoy no hay adaptador: `photo-ports.ts` sólo enruta las dos lecturas | No implementado |
| F3 | Productor de `pg_notify('photo_processing')` | `photo_activate` deja `state='processing'` y notifica; **0 consumidores** (R-02, P0). Sin productor, el estado `processing` es terminal ⇒ onboarding colgado | No existe |
| F4 | `SUPABASE_SERVICE_ROLE_KEY` en el runtime de Production | `/api/photo/*` deniega con `service_role_key_missing`; sin secreto no hay foto ni blur ni original | Ausente del alcance de Vercel |

### §7.2 SAFE_AFTER_CUTOVER

- Cascada de reveal completa (`photo_request_reveal` → `respond` → `authorize_original` → `revoke`): las capacidades están `NOT_IMPLEMENTED_YET` y **no** son precondición de onboarding. `photo.readOriginal` exige autorización explícita en servidor, así que su existencia no abre nada por sí sola.
- Buckets `chat-private`, `chat-public`, `card-media`: pertenecen a verticales que no están en el corte.
- Subida de avatar de perfil público (fuera del contrato de foto de privacidad).

### §7.3 BLOCKED

- Cualquier promoción de `photo.*` distinta de las dos lecturas congeladas: `capability_promotion: FORBIDDEN` y las 12 restantes no tienen evidencia.
- Productor de imagen «de mentira» que marque `ready` sin derivado real: rompería la promesa de privacidad (el blur se sirve desde `profile-blurred`, no se genera en cliente).

> **`PHOTO_STORAGE_BLOCKERS = 4`** (F1–F4). F3 es el bloqueante P0 ya registrado como R-02.

---

## §8 MODERATION_AND_ACCOUNT (fuera del gate, declarado)

No se resuelve nada de esta sección; se declara el acoplamiento para que el corte no lo pise.

| Pieza | Acoplamiento con identidad | Estado | Gate |
|---|---|---|---|
| `access_restricted` | `is_eligible` lo exige `false`. Sin la columna, **toda** alta es no elegible; con ella, la sanción de moderación puede apagar la elegibilidad de un usuario real | Columna ausente en Production (A1) | Este candidato (columna) / moderación (efecto) |
| `R-04A` moderación mínima de lanzamiento | Una plataforma que da cuentas sin poder sancionar es un riesgo de producto y legal | `NOT_IMPLEMENTED_IN_CONTRACT` (P0) | Producto + ingeniería, antes del switch público |
| `R-04` paquete de moderación QA | Es el sustrato que aplicaría sanciones | `READY_NOT_EXECUTED` | Gate propio |
| `R-03` / `AMD-13` borrado de cuenta | 2 FK impiden el borrado duro; el plazo legal elegido es **7 días** (D-PRIV-01) | Abierto, `P0=NO` | `V2_AMD_13_FK_ENMIENDA_R1` |
| `D-LEG-05` menor confirmado | Confirmación por owner/admin, no por quien abrió el caso | Aplicada; 2 FK impiden el efecto | Igual que `AMD-13` |

**Regla:** el corte de identidad **no** implementa moderación, no cambia el modelo de sanciones y no resuelve legal. Sólo garantiza que las columnas que `is_eligible` lee existen y son neutras (`access_restricted = false`).

---

## §9 CUTOVER_SEQUENCE

Diseño del orden; **ningún paso se ejecuta en este gate**.

| # | Paso | Gatea | Salida esperada | Aborta si |
|---|---|---|---|---|
| 1 | `read_only_preflight` | Nada | Medición de índices, FK y políticas reales de Production (canal manual de sólo lectura) | Cualquier diferencia con A1–A6 no explicada |
| 2 | `production_diff_validation` | 1 | Diff cerrado objeto-por-objeto contra el candidato limpio | Existe objeto en Production que el candidato pisa sin declararlo |
| 3 | `backend_candidate` | 2 | A1–A8 escritos como scripts idempotentes + rollback | Fallan en Postgres desechable o en prueba negativa |
| 4 | `frontend_provider_candidate` | — | Adaptadores `onboarding.*` y `profile.*` + productor de foto (R-02) bajo el gate, sin certificar | Toca `src/contracts/` o cambia defaults productivos |
| 5 | `owner_authorization` | 3, 4 | Autorización explícita por escrito para ejecutar en Production | Falta cualquiera de O-01…O-04 |
| 6 | `backend_execution` | 5 | A1–A8 aplicados a Production por el canal manual | Error a mitad ⇒ rollback A8 |
| 7 | `provider_switch` | 6 | Build de V2 servido en Production con `VITE_SUPABASE_*` + secreto de servidor | El verificador 1–3 falla |
| 8 | `post_run_verification` | 7 | Los 11 checks de §11 en verde | Cualquier check en rojo ⇒ paso 10 |
| 9 | `smoke_tests` | 8 | Alta real + confirmación + onboarding completo + lectura de blur con una identidad nueva desechable | El alta no llega a `eligible` |
| 10 | `rollback_decision` | 9 | Decisión registrada: continuar, corregir, revertir | — |

**Nota dura:** el paso 9 es el único que prueba el corte de verdad, y hoy **no puede pasar** con el estado medido: el alta llega a `bootstrap`, `onboarding` es `null`, no existe adaptador de onboarding y la foto no tiene productor. El diseño está listo; la ejecución está bloqueada por §12.

---

## §10 ROLLBACK_DESIGN

`NO_EXECUTION`. El rollback se diseña, no se corre.

| Campo | Diseño |
|---|---|
| **trigger** | Cualquiera de: verificador 1/2/4/5 en rojo; tasa de error 5xx > umbral en `/api/photo/*`; alta sin `profiles`; recursión RLS visible en logs; petición del owner |
| **scope** | (a) revertir el **despliegue** al build anterior servido; (b) revertir **A1–A8** en orden inverso con el script de A8; (c) revocar variables del runtime que el candidato introdujo |
| **data_created_during_window** | Cuentas y perfiles creados por usuarios reales **no se borran** durante el rollback: se marcan y se conservan. El borrado es una decisión legal (§12, X-02), nunca un efecto colateral de revertir DDL |
| **auth_sessions** | Los refresh tokens viven en `sessionStorage` del navegador del usuario. El rollback **no puede** invalidarlos desde el cliente: si se revierte el proyecto de identidad, hay que decidir si se invalidan en servidor (romper sesiones) o se dejan huérfanas. Se documenta; no se ejecuta |
| **frontend_provider_selector** | **No existe en V2** (grep 0 lecturas de `VITE_AUTH_PROVIDER`). No hay interruptor de configuración que voltear: el rollback es **redeploy del build anterior**. Este es el motivo por el que el diseño **no** introduce un selector: crearía una segunda ruta de identidad que nadie prueba |
| **backend_changes** | A1–A8 se escriben con `if not exists` / `create or replace` y cada uno lleva su reverso. Las 25 funciones y 18 tablas de V1 **no se tocan** ⇒ el reverso nunca tiene que restaurar V1. Regla: ningún objeto preexistente se modifica salvo el trigger (§3.2), que se revierte restaurando su cuerpo previo documentado |
| **irreversibilidad declarada** | Lo único no reversible es el **correo enviado** y las **cuentas creadas** durante la ventana. Por eso la secuencia exige que el paso 7 no ocurra antes de que el paso 9 pueda pasar en un entorno controlado |

---

## §11 VERIFIER_DESIGN

11 checks, cada uno con comando/consulta de sólo lectura y criterio binario. Ninguno se ejecuta aquí.

| # | Check | Cómo se mide | Pasa si |
|---|---|---|---|
| 1 | `auth_provider_is_supabase` | `GET /auth/v1/health` del proyecto del build servido + `getState` con credenciales válidas | Health 200 y el access token decodifica `role:authenticated` con `ref` del proyecto esperado |
| 2 | `supabase_session_restores` | Recarga en pestaña nueva tras login | `auth.getState` devuelve sesión sin volver a pedir contraseña **o** el fallo se documenta como per-tab (`sessionStorage`) y el usuario recibe flujo de login, no un error. *(Nota: `sessionStorage` no cruza pestañas; el check debe declarar cuál de los dos comportamientos es el aceptado, y eso es decisión, no implementación)* |
| 3 | `no_service_role_browser` | Inspección del bundle servido | El secreto de servidor no aparece en ningún chunk público; ningún `role:service_role` se decodifica desde código de cliente |
| 4 | `signup_contract` | Alta con email nuevo | Crea usuario; sin confirmación ⇒ `confirmationRequired:true`; email duplicado ⇒ `INVALID_INPUT` (y se registra la ambigüedad de §4) |
| 5 | `signin_contract` | Login antes/después de confirmar | Antes ⇒ `NOT_CONFIRMED`; después ⇒ sesión válida |
| 6 | `onboarding_state` | `onboarding_get_state` con sesión nueva | Devuelve etapa y `requirements` con las claves `auth_confirmation/age/policy/photo`; la etapa avanza en el orden del modelo |
| 7 | `profile_access` | `profile.getOwn` de A y `profile.get` de B | A lee su fila; B no puede leer campos privados de A; `bio`/`city` presentes |
| 8 | `photo_privacy` | `/api/photo/blurred` y `/api/photo/original` con y sin autorización | Blur siempre servible con sesión; original sólo tras autorización; sin autorización ⇒ denegación explícita, nunca bytes |
| 9 | `requests_auth` | Envío de solicitud A→B y respuesta | Se crea con `clientMutationId` estable; reintento no duplica; bloqueo invalida la solicitud vigente |
| 10 | `private_chat_auth` | Lectura de conversaciones con sesión | **No hay recursión RLS** (error 42P17 ausente); mensajes sólo de conversaciones propias |
| 11 | `production_capability_truth` | `capabilities.json` del build servido vs estado real | Toda operación `CERTIFIED_AVAILABLE` responde de verdad y toda no certificada sigue cerrada. **El verificador falla si el manifiesto certifica algo que no funciona** |

**Regla transversal:** el verificador nunca certifica por «no dio error». Cada check tiene un caso negativo obligatorio (§9, prueba en negativo ya exigida por `chactivo-sql-validacion-local-desechable`).

---

## §12 BLOCKER_MATRIX

Cada bloqueante en **una** clase. Orden dentro de la clase = orden de resolución.

### MUST_FIX_BEFORE_IDENTITY_CUTOVER — **9**

| ID | Bloqueante | Evidencia |
|---|---|---|
| C-01 | Sin canal DDL de Production (`SUPABASE_ACCESS_TOKEN`/`PGPASSWORD` ausentes): los artefactos se pegan a mano y nadie puede aplicar un hotfix durante la ventana | `CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL`; recon §0 |
| C-02 | Falta todo el sustrato V2 en Production: 10 tablas, 44 funciones, 4 buckets | recon §2/§4 |
| C-03 | `profiles` sin `bio`, `city`, `access_restricted`, `age_rule_version` ⇒ `is_eligible` no puede evaluarse | V1 migration 001 vs QA packet 1028-1032, 1469-1471 |
| C-04 | `platform_settings` y `product_rules` ausentes ⇒ `app_get_rules` levanta `BACKEND_NOT_READY: no active product_rules row` | QA packet |
| C-05 | Trigger de registro depende de metadatos que el cliente no envía (`username`); su existencia en QA es UNKNOWN | `supabase-auth-session.ts:411` vs migration 001 |
| C-06 | Camino de confirmación inutilizable: `mailer_autoconfirm:false`, SMTP UNKNOWN, `callbackAllowlistConfigured:false`, `auth.requestRecovery`/`completeRecovery` sin cablear | recon §1; `environment-manifest.json`; `auth-ports.ts` |
| C-07 | Foto obligatoria sin salida: sin adaptador de subida, sin productor de `photo_processing`, sin buckets ⇒ toda cuenta nueva queda en `photo`/`processing` | `photo-ports.ts`; R-02; recon §2 |
| C-08 | Recursión RLS de chat privado confirmada y hotfix no aplicado | §6 |
| C-09 | `SUPABASE_SERVICE_ROLE_KEY` fuera del alcance de Vercel ⇒ `/api/photo/*` deniega | `AI_VERCEL_ENV_CLEANUP_REPORT.md`; `route.ts` |

### MUST_FIX_BEFORE_PUBLIC_SWITCH — **8**

| ID | Bloqueante |
|---|---|
| P-01 | R-02: productor de foto inexistente (P0). Gate `V2_PHOTO_PRODUCER_IMPLEMENTATION_R1` |
| P-02 | R-04A: moderación mínima `NOT_IMPLEMENTED_IN_CONTRACT` (P0) |
| P-03 | R-03 / `AMD-13`: borrado de cuenta imposible por 2 FK; plazo legal 7 días ya decidido |
| P-04 | R-04: paquete de moderación QA `READY_NOT_EXECUTED` |
| P-05 | `app.getRules` no certificada: la paginación del contrato depende de reglas con evidencia |
| P-06 | 100/102 capacidades no `CERTIFIED_AVAILABLE` (2 de 102 hoy): el switch público con dos lecturas de foto no es un lanzamiento |
| P-07 | SEO: 9 URLs / 46 reglas verificadas en preview, **no** en un despliegue V2 de Production (que no existe) |
| P-08 | V2 no tiene proyecto Vercel propio (C-2) y arrastra dependencia de bun (C-3); `DEC-INFRA-01` decidió el runtime pero no está materializado |

### CAN_FOLLOW_AFTER_IDENTITY_CUTOVER — **5**

| ID | Elemento |
|---|---|
| N-01 | `presence_leases` + `presence_*` (presencia «en línea visible») |
| N-02 | Funciones de dominio `requests_*`, `safety_*`, `person_card` |
| N-03 | Buckets `chat-private`, `chat-public` |
| N-04 | Realtime (`realtime.*` 8 operaciones; sólo `photo.listRevealRequests` tiene stream hoy) |
| N-05 | Cascada de reveal de foto (`photo_request_reveal`…`revoke_reveal`) |

### COUNSEL_DEPENDENT — **3**

| ID | Elemento |
|---|---|
| X-01 | Edad: se **atesta**, no se verifica. El contrato de signup no puede exigir un dato que el backend no puede probar |
| X-02 | Retención de las cuentas creadas durante la ventana de corte (13 plazos, 1 fijado) |
| X-03 | Semántica de sanción: `access_restricted` es una columna de identidad que produce un efecto de moderación sin contrato que lo respalde |

### OWNER_DECISION_REQUIRED — **4**

| ID | Decisión | Por qué no puede tomarla ingeniería |
|---|---|---|
| O-01 | Qué se hace con los 4 usuarios Supabase existentes (`UNKNOWN`): se aceptan como intocables y se acepta que un re-registro con su email devuelva `INVALID_INPUT`, o se define otro trato | Toca identidades reales; el gate prohíbe borrar, migrar y adoptar, pero no puede decidir el silencio del error |
| O-02 | Montar Auth de V2 en el **mismo** proyecto de Production (`uvgg…`, compartido con los datos V1) frente a liberar un slot de proyecto | No hay slot seguro disponible (3 proyectos, 2 activos) y la decisión tiene radio de impacto sobre V1 |
| O-03 | Invitados: `RE_REGISTER` + `AuthSession.status` incluye `anonymous_denied`. Qué pasa con los invitados Firebase vivos | Cambia el producto y el copy, no la ingeniería |
| O-04 | Política de altas durante la ventana: ¿signup abierto (y cuentas a conservar) o cerrado? | Determina el rollback y la retención (X-02) |

**Total bloqueantes abiertos = 29** (9 + 8 + 5 + 3 + 4). Los `CAN_FOLLOW` se listan para que no se confundan con olvidos, no porque bloqueen.

---

## §13 OUTPUT

```yaml
IDENTITY_CUTOVER_CANDIDATE_DESIGNED: YES
LEGACY_USERS_MIGRATED: 0
EXISTING_SUPABASE_USERS_TOUCHED: 0
PRODUCTION_CANDIDATE_ARTIFACTS: 8        # A1..A8; A6/A7 condicionados por R-02
BLOCKERS_BEFORE_IDENTITY_CUTOVER: 9      # C-01..C-09
BLOCKERS_BEFORE_PUBLIC_SWITCH: 8         # P-01..P-08
PRIVATE_CHAT_RLS_BLOCKER: YES            # hotfix autorizado y NO aplicado; gate separado
PHOTO_STORAGE_BLOCKERS: 4                # F1..F4
OWNER_DECISIONS_REQUIRED_NOW: 4          # O-01..O-04
PRODUCTION_MUTATIONS: 0
QA_MUTATIONS: 0
SQL_EXECUTED: 0
ENV_CHANGED: 0
APPROVED_TREE_CHANGED: 0
DEPLOY: NO
```

**Hechos que el brief no traía (medidos en este gate):**

1. **V2 no tiene selector de proveedor.** `VITE_AUTH_PROVIDER` no se lee en ninguna parte de `v2-integration/approved/src/`. El «switch» es el build servido + la certificación. Por eso el rollback es un redeploy, no un cambio de configuración.
2. **El adaptador de sesión no puede producir `eligible`.** Devuelve `bootstrap` con `onboarding: null` (`supabase-auth-session.ts:204`). Sin adaptador de `onboarding.*` ni `profile.*`, montar identidad no enciende ninguna capacidad: cambia `BACKEND_NOT_READY` por «sesión válida sin elegibilidad».
3. **El alta envía `display_name`, no `username`**, mientras el trigger V1 inserta `username` desde metadatos ⇒ username técnico `Usuario_<8>` y `profile_role` nunca elevado (correcto, pero implícito).
4. **La aprobación de políticas de QA es incompatible con el V1 público**: el sustrato V2 no concede nada a `anon`, y hoy `profiles` de Production sí se lee anónimamente (3 filas). Es una decisión, no un detalle de grants.
5. **`user_already_exists` se traduce a `INVALID_INPUT`**: la colisión con los 4 usuarios preexistentes es invisible para el usuario. Es el riesgo concreto de `RE_REGISTER`.
6. **`sessionStorage` no cruza pestañas**: la restauración de sesión funciona por pestaña. El verificador 2 debe declarar si eso es aceptable o es un cambio de transporte pendiente.

**Límites conservados:** 0 mutaciones, 0 SQL ejecutado, 0 cambios de entorno, 0 cambios bajo `approved/`, 0 promociones de capacidad, 0 usuarios creados/actualizados/migrados, 0 deploys. Índices, FKs, políticas y realtime de Production siguen **UNKNOWN** por ausencia de canal DDL.

---

**verdict: success: V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_READY**
**stop: true**
