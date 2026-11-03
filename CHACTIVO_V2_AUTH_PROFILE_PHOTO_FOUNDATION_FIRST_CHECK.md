# CHACTIVO V2 — AUTH_PROFILE_PHOTO_FOUNDATION · chequeo obligatorio previo

Gate: `CHACTIVO_V2_FUNCTIONAL_RECOVERY_PRIORITY_RESET` (`immediate_priority.mode: FUNCTIONAL_RECOVERY_FIRST`)
Owner: Daniel · Fecha: 2026-10-25 · Modo: sólo lectura sobre canónico y legacy; **0 mutaciones**, 0 accesos a Supabase, 0 commits, 0 despliegues.

---

## 1. Paso 0 — preservación del delta Chat batch 02 (ejecutado primero)

Artefactos en `v2-integration/preserved/chat-batch-02-20261025/` (dentro del repo, **sin commitear**, sin mergear):

| Artefacto | SHA-256 |
| --- | --- |
| `chat-batch-02.patch` (44 482 B) | `b516d42c858cb4e9f695e2ff4cfc6c092f147e412e50b0d60c5b3b877ffc6010` |
| `chat-batch-02-files.tar.gz` (13 834 B) | `6642ecec922e823da0ae992f313a484a3650a9a8ea00fcc5dc2951344cc12230` |
| `SHA256SUMS.txt` (11 rutas) | verificados extrayendo el tar: **11/11 OK** |
| `receipt.json` | `patch_apply_verified_onto_canonical: true` |

- Delta: **9 modificados + 2 nuevos** (`src/components/v2/ChatPanes.tsx`, `src/routes/_app/chat.tsx`), rutas exactas conservadas.
- Verificación del patch: árbol scratch con los 351 ficheros de código del canónico → `git apply -p1` → comparación byte a byte con el workspace → **idéntico en los 11**.
- Canónico sin tocar en la misma fecha: **38 321 ficheros** totales, **351** de código, manifest `9d73fb29b971e0ffcb7d5f6add7d867b9466e37d558415c230828e3033aca595`, mtime más reciente `2026-10-22T19:45:35.908Z`.
- Nota operativa: el workspace vivo sigue en `%TEMP%\chactivo-v2-chat02-20261025` (volátil). El patch + tar del repo son la copia durable. Regenerar el tar cambia su SHA (gzip), no su contenido.

---

## 2. Chequeo obligatorio — mapa real de las seis áreas

### 2.1 Estado por área

| Área | Contrato V2 | UI V2 | Implementación funcional |
| --- | --- | --- | --- |
| Supabase Auth | Sí: `auth.getState/signIn/signUp/signOut/requestRecovery/completeRecovery` (`src/contracts/ports.ts:17-22`) | Sí: `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`, `/auth/callback`, `AuthForms.tsx` | **No.** `available:false` en las 6 |
| Perfil propio | Sí: `profile.getOwn/get/updateOwn` (`ports.ts:26-28`), `OwnProfileVM` (`models.ts:52-60`) | Sí: `/perfil`, `/u/$personId`, `ProfileEditor` | **No.** `available:false` en las 3 |
| Incorporación / completitud | Sí: `onboarding.getState/acceptPolicyAge/complete` (`ports.ts:23-25`), `OnboardingState` (`models.ts:34-39`) | Sí: `/incorporacion`, `/incorporacion/foto`, `EligibilityGate` | **No.** `available:false` en las 3 |
| Foto obligatoria | Sí: `stage:'photo'`, `canComplete`, `photoVersion`, `onboarding.complete.expectedPhotoVersion` | Sí: `PhotoPipeline.tsx` | **No.** `available:false` |
| Blur | Sí: `PhotoPresentation{kind:'blurred', presentationHandle, revealState, canOpenOriginal}` + `photo.readBlurred` | Sí: `BlurredAvatar` (`PhotoPresentation.tsx:11-28`) | **No.** `available:false` |
| Reveal | Sí: `photo.requestReveal/listRevealRequests/respondReveal/cancelReveal/revokeReveal/readOriginal`, `RevealRequestVM` | Sí: `PhotoControls`, `RevealRequests`, `RevealActions` | **No.** `available:false` |

Cifras verificadas de `src/contracts/capabilities.json` (contrato `2.0.0-design.2`, `remoteCertification:false`):

- 102 features del catálogo → **0 con `available:true`** (34 `NOT_IMPLEMENTED_YET`, 53 `AVAILABLE_AFTER_BOUNDED_FIX`, 15 `NOT_NEEDED_V2`).
- De las 25 operaciones de auth/perfil/onboarding/photo, **25/25 `available:false`**.

Composición de producción, textual en `src/v2/runtime.tsx:17`:

```ts
export const ports: Ports = gatePorts(createUnavailablePorts());
```

`gatePorts` (`src/v2/availability.ts:84-101`) convierte cualquier operación no certificada en `BACKEND_NOT_READY`. El **build del navegador no incluye ningún SDK de Supabase**: `package.json` no tiene `@supabase/*`, y no existe ni un `createClient` en la app V2.

### 2.2 Lo que sí existe en el backend (catalogo físico capturado 2026-10-24, owner manual)

- `profiles`: existe (`supabase/migrations/202608270001_identity_profiles.sql:7-21`). Sólo `username` es `NOT NULL`; `avatar_url`, `age`, `comuna`, `profile_role` son **nullable**. No hay guard de completitud ni de foto.
- `media_objects`: existe como puntero (`bucket_id`, `object_path`, `mime_type`, `byte_size`, `visibility`) — **sin variantes, sin estados de procesamiento, sin derivado borroso** (`202608270003_opin_baul_media.sql:5-16`).
- Bucket `avatars`: **`public = true`** (`202608270004_rls_storage_realtime.sql:438`). La foto original es recuperable por URL.
- `user_migration_map` (`firebase_uid → supabase_user_id`, estados `pending/imported/linked/recovery_required/skipped/error`): existe, **sin política ni grant de cliente** (`:49-59`; `202608270035_explicit_table_grants.sql:12`). Indica que la migración de identidad Firebase→Supabase se diseñó pero no se cableó.
- **No existe** ninguna tabla, RPC, trigger ni edge function de `reveal` / `photo_reveal` / `onboarding` / `photo_versions`: búsqueda en `supabase/`, `functions/`, `src/services/` → **0 coincidencias**.
- Inventario de tablas revisado (39 migraciones): no hay `profile_photos`, `photo_*`, `reveal_requests` ni `onboarding_*`.

### 2.3 Cómo lo hace hoy el legacy (referencia)

- Auth Supabase real y completa: `src/config/supabase.js` (cliente, `persistSession`, `autoRefreshToken`, `detectSessionInUrl`), `src/services/supabaseAuthService.js` (signUp/signIn/signOut/anonymous/onAuthStateChange), `src/contexts/SupabaseAuthProvider.jsx` (hidratación, `ensureSupabaseProfile`, registro). Conmutador `src/config/authProvider.js` con **Firebase por defecto**.
- **Identidad viva en producción: Firebase**, no Supabase. Supabase se usa para datos (chat, baúl, OPIN) con identidad Firebase; `VITE_AUTH_PROVIDER` no aparece en ningún `.env` versionado.
- Perfil propio: `src/services/supabaseProfileService.js:154-164`, `.from('profiles').select(...).eq('id', selfId)`; no existe `profile_getOwn` como SQL (sólo en comentarios). Lecturas de terceros por RPC (`r25_safe_profile_read`).
- Subida de foto: `src/services/photoUploadService.js` + `supabaseMediaService.js` (compresión **cliente** a ≤80 KiB/400 px, bucket `avatars`, ruta `<uid>/principal/...`).
- **Blur: sólo CSS sobre la imagen real.** `ChatMessages.css:936-939` (`filter: blur(7px) saturate(0.88) brightness(0.9)`), `PrivateChatWindow.jsx:1483`, `TarjetaUsuario.jsx:165-168`. Sin derivado, sin bucket privado, sin URL firmada.
- **Reveal: sólo estado de cliente.** `sessionStorage` (`TarjetaUsuario.jsx:98-99`) y `Set` en memoria (`ChatMessages.jsx:106`). No hay autorización, ni auditoría, ni revocación.

---

## 3. Qué es reutilizable (y qué no)

**Reutilizable tal cual como fuente, adaptándolo al contrato V2:**

1. `src/config/supabase.js` — configuración de sesión (ajustable a la política de almacenamiento que se decida).
2. `src/services/supabaseAuthService.js` — las cuatro operaciones + `onAuthStateChange` → mapean 1:1 a `auth.*` del contrato V2.
3. `src/contexts/SupabaseAuthProvider.jsx` — hidratación y `ensureSupabaseProfile`.
4. `src/services/supabaseProfileService.js` — contrato de campos del perfil propio, allow-list de update.
5. `src/services/supabaseMediaService.js` + `photoUploadService.js` — validación y compresión; sirven para `photo.beginUpload/upload` **sólo** si se acepta compresión en cliente (no sustituye al procesamiento servidor que exige el contrato).
6. `src/services/r25SafeReadService.js` — disciplina de lectura segura ya certificada para terceros.
7. Precedente de frontera servidor: `supabase/functions/ai-moderate/*` (auth por JWT, secretos sólo en el runtime, CORS con allowlist).

**No reutilizable para las reglas de producto:**

- El blur CSS y el reveal por `sessionStorage` **violan** la regla «Never expose an unblurred protected photo by client-side convention alone»: la foto original está en un bucket público. No se portan como autorización; sirven, como mucho, como referencia visual.
- No hay gate de completitud ni de foto obligatoria en el backend: hay que construirlo.

---

## 4. Operaciones de contrato que faltan

**Capa frontend V2 — faltan 0 operaciones.** El contrato ya cubre las seis áreas (25 operaciones). Lo que falta es el **adaptador**: no existe composición `Ports` real, ni dependencia, ni lectura de entorno.

**Capa backend — falta todo lo que las reglas de producto exigen:**

| Regla de producto | Pieza backend necesaria | Estado |
| --- | --- | --- |
| Registro obligatorio / anónimo sin lectura de comunidad | Auth Supabase + RLS por `auth.uid()` | Auth existe en Supabase; RLS de chat ya certificada (R2.5). Identidad V2 no cableada |
| Perfil completo obligatorio | Requisitos + recibos (`onboarding_requirements`/receipts) y elegibilidad | **Ausente** |
| Foto obligatoria | Estado de foto por versión + bloqueo de participación | **Ausente** |
| Foto borrosa por defecto | Derivado borroso en servidor (variante) + bucket privado + puerto de bytes autenticado | **Ausente** |
| Reveal selectivo, auditable y revocable | Dominio de reveal (solicitudes, grants, revocación, auditoría) + stream | **Ausente** (0 coincidencias en todo el repo) |
| Nunca exponer el original por convención de cliente | `photo.readOriginal` servido por servidor con autorización | **Ausente** |

---

## 5. Entorno seguro de prueba funcional

Verificado en esta máquina y en el repo:

| Opción | Estado |
| --- | --- |
| Supabase local (`supabase start`) | **Imposible hoy**: CLI 2.62.10 presente, pero **no hay Docker** en la máquina y no existe `supabase/config.toml` |
| Clúster PostgreSQL temporal | **Es lo que se usó históricamente** (`scripts/r25-b4-parity-harness.mjs`, puerto 55432; R1 B01 usó 55281). Prueba RPC/RLS, **no** Auth/Storage/HTTP |
| Proyecto Supabase QA separado | Sólo hay un segundo ref en `.env.qa.local`: `tjigzcyoogmvdkivypym`. Su contenido, propiedad y certificación **no están verificados** |
| Vercel Preview con Supabase | **No es entorno de prueba**: no hay variables de Supabase en scope Preview que apunten a otro proyecto; un Preview hablaría contra `uvggszuvxdrdbaaedqyr`, el backend de producción (`R2_5_STAGE_B_V2_VISUAL_PATCH_AND_AUTH_PREFLIGHT.md:184-201`) |
| Harness `/_review` | Visual únicamente: shims marcan todo como `CERTIFIED_AVAILABLE` y las mutaciones siguen fallando. No certifica nada |

**Conclusión:** hoy no existe un entorno donde probar funcionalmente registro, foto y reveal sin tocar producción. Es la primera decisión bloqueante.

---

## 6. Ruta de integración propuesta (no ejecutada)

| Fase | Contenido | Requiere del owner |
| --- | --- | --- |
| F0 | Elegir entorno no-productivo (Docker local / proyecto QA dedicado) | Decisión + provisión |
| F1 | Adaptador `auth.*` contra Supabase Auth, con la política de sesión que se decida; `profile.getOwn/updateOwn` sobre `profiles` + `r25_safe_profile_read` para terceros | Autorización de dependencia + entorno |
| F2 | Gate de completitud: requisitos/recibos de edad y política, `onboarding.getState/acceptPolicyAge/complete` | SQL nuevo (lo ejecuta Daniel) |
| F3 | Pipeline de foto: subida, versión, **derivado borroso en servidor**, bucket privado, `photo.readBlurred` por puerto autenticado | SQL + Storage + decisión de arquitectura de bytes |
| F4 | Dominio reveal: solicitudes, grants auditables, revocación, stream | SQL + RLS + RPC |
| F5 | Certificar cada operación en `capabilities.json` **con evidencia** (hoy `:null`) | Revisión de evidencia |

Dos arquitecturas posibles para F1/F3, decisión del owner:

- **(a) Navegador con `@supabase/supabase-js` + anon key + RLS** — es lo que anticipa `environment-manifest.json` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Simple; obliga a que el bucket borroso y el original estén protegidos por RLS/URLs firmadas, nunca públicos.
- **(b) Frontera de servidor (server functions de TanStack Start / Nitro)** — el navegador nunca ve credenciales ni el original sin autorización; encaja con `serverOnlySecrets` del manifiesto y con el precedente `ai-moderate`. Más trabajo, más garantías para la regla «nunca por convención de cliente».

---

## 7. Decisiones que esperan al owner (no hay avance posible sin ellas)

1. **Entorno no-productivo**: ¿Docker Desktop para Supabase local, o proyecto QA dedicado? ¿Cuál es el ref autorizado?
2. **Arquitectura de adaptador**: (a) cliente + RLS, o (b) frontera de servidor.
3. **Dependencia nueva** en V2: añadir `@supabase/supabase-js` (decisión de cadena de suministro).
4. **Identidad**: al activar Supabase Auth, ¿qué se hace con los usuarios Firebase existentes (`user_migration_map`)? Es decisión de producto, no de código.
5. **Quién ejecuta el SQL** de F2–F4 (por precedente, Daniel a mano en el editor de Supabase, y **fuera de producción**).

---

## 8. Límites de este chequeo

- No se tocó `v2-integration/approved/` (manifest verificado antes y después).
- No se accedió ni se mutó Supabase (ni producción ni QA). No se leyó ningún valor de credencial, sólo nombres de variables.
- No se activó ningún proveedor de auth, no se añadieron dependencias, no se modificó SQL/RPC/RLS.
- No se hicieron commits ni despliegues.
- Los hallazgos marcados con `archivo:línea` provienen de lectura directa; las cifras de catálogo y de esquema fueron verificadas de forma independiente.
- El servidor de revisión sigue vivo en `http://127.0.0.1:4172`, pero sólo muestra las pantallas **ya existentes** (fail-closed o simuladas por el harness); no hay funcionalidad nueva que revisar todavía.
