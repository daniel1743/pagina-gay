# CHACTIVO V2 — MASTER EXTREME PRE-PRODUCTION READINESS AUDIT R1

**Gate:** `V2_MASTER_EXTREME_PREPRODUCTION_READINESS_AUDIT_R1`  
**Modo:** `AUDIT / RECON / GAP ANALYSIS / PRODUCTION READINESS`  
**Fecha de corte:** 2026-10-31  
**Resultado:** auditoría de solo lectura. No se ejecutaron migraciones, SQL, imports remotos, deploys ni mutaciones en Firebase, QA o Production.

## Criterio y límites

Se auditó el estado físico actual del repositorio, el frontend canónico V2, los manifiestos y reportes recientes, y la evidencia QA/Production disponible. Firebase se trató como **LEGACY ONLY** y Supabase como autoridad de V2. Los documentos históricos se usaron como evidencia secundaria; cuando hubo contradicción, prevaleció el código/estado observable más reciente.

No se reabrieron superficies certificadas bajo `FROZEN_100` (geometría de Chat, tabs/header/notice/composer, visuales Phase 1 y shells ya cerrados). `Esencias` standalone sigue oculto y no se contabiliza como blocker de lanzamiento por decisión de producto. `Chat as Product Brain` se mantiene como estrategia, no como requisito P0.

## 1. Estado físico y procedencia

```text
PHYSICAL_REPO_PATH = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
ACTIVE_WORKTREE = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
ACTIVE_BRANCH = integrar-cambios
GIT_HEAD = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
GIT_STATUS_SUMMARY = 1038 entradas porcelain modificadas/no rastreadas; no hay worktree limpio
GIT_DIRTY_FILES = 1038 entradas (1037 antes de añadir este informe)
APPROVED_TRACKED_BY_GIT = NO (git ls-files v2-integration/approved = 0)
CANONICAL_FRONTEND_PATH = v2-integration/approved
LEGACY_FRONTEND_PATH = src/
```

El directorio canónico existe y contiene el árbol V2, pero su ausencia total en `git ls-files` impide demostrar qué versión se publicaría. La raíz `src/` mantiene el V1/legacy; contiene Firebase como proveedor por defecto y no debe confundirse con V2.

### Paquetes/documentos actuales relevantes

Los siguientes artefactos son los más recientes y directamente relevantes (31-10-2026 salvo indicación):

- `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1.md`: 19/19 pruebas locales y 38/38 verificaciones locales, pero foundation no aplicada a QA real; veredicto `PARTIAL`.
- `V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1.md`: export Principal500 bloqueado por cuota Firestore; OPIN sanitizado local disponible, no importado.
- `V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1.md`: migración scrypt técnicamente posible para parte de email/password, pero inputs y mapping no certificados.
- `V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2.md` y `scripts/v2-chat-opin-migration-runner.mjs`: runner local, dry-run/validate/plan/execute guardado; no hace llamadas remotas.
- `V2_TEMPORARY_AVATAR_SELECTION_CONTRACT_R1.md`: `set_temporary_avatar` sólo candidato local/QA; no hay función viva certificada.
- `V2_P0_PHOTO_PRIVACY_REVEAL_QA_RECERTIFICATION_R1.md`: dominio QA estructuralmente presente, pero comportamiento autenticado y storage end-to-end no certificados.
- `V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1.md` (30-10-2026): Production sigue con identidad Firebase y esquema legacy/partial; no es V2-ready.
- `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md`: registro histórico más reciente de blockers agrupados; reporta 24 filas abiertas, 6 bloqueadas por dependencia y 28 switch blockers pendientes.
- `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md`: `vercel.json` raíz aún describe V1 SPA; no prueba despliegue de `approved` como runtime V2.
- `CHACTIVO_SUPABASE_ENVIRONMENTS.json`: QA canónico `lbabocnkvdxjuddbaarn`; Production canónico `uvggszuvxdrdbaaedqyr`.

## 2. Estado real del frontend canónico

`v2-integration/approved/package.json` define Bun 1.3.3, TanStack Start/Nitro/Vite y los comandos canónicos. `src/v2/runtime.tsx` compone puertos de producción con `createUnavailablePorts()` y habilita fixtures únicamente bajo `import.meta.env.DEV && VITE_LOCAL_VISUAL_QA === 'true'`. `src/contracts/runtime.ts` falla cerrado con `BACKEND_NOT_READY`; `canUse()` exige `CERTIFIED_AVAILABLE` y evidencia remota.

El manifiesto actual de capacidades contiene 107 features: 2 `CERTIFIED_AVAILABLE`, 32 `NOT_IMPLEMENTED_YET` y 85 con `BACKEND_NOT_READY`; `remoteCertification=false`. Las dos capacidades certificadas corresponden a lecturas de foto protegida, no a auth, salas, mensajes, OPIN, privados, solicitudes, notificaciones ni perfil completo.

Las rutas V2 están presentes (públicas: inicio, regiones, FAQ, auth/legal; protegidas: Ahora, Personas, Perfil, Chat/Salas, Privados, Solicitudes, Notificaciones, OPIN, Esencias y soporte). La presencia de una ruta no equivale a disponibilidad productiva: `WithRules`/`EligibilityGate` y los puertos fail-closed bloquean el uso cuando `app.getRules` o el contrato de backend no están certificados.

### Validación local no mutante

| Comprobación | Resultado | Lectura correcta |
|---|---|---|
| `tsgo --noEmit` desde `v2-integration/approved` | PASS, exit 0 | TypeScript compila en el árbol local existente |
| `vitest run` canónico | ENVIRONMENT_BLOCKED | Vite/Vitest falla al cargar config con `spawn EPERM`; no es PASS |
| ESLint canónico | ENVIRONMENT_BLOCKED/INCOMPLETE | proceso sin salida útil, interrumpido; no es PASS |
| Bun | MISSING en runner Codex | `bun` no está disponible en esta sesión |
| Build canónico actual | UNPROVEN | no se ejecutó una build mutante durante auditoría; existe `.output`, no `dist` |

## 3. QA vs Production — matriz de autoridad

| OBJECT | QA (`lbabocnkvdxjuddbaarn`) | Production (`uvggszuvxdrdbaaedqyr`) | EXPECTED_V2_STATE | DIFFERENCE | BLOCKER | ACTION_REQUIRED |
|---|---|---|---|---|---|---|
| Auth/session | 36 usuarios medidos; contratos V2 aún no certificados | 4 usuarios; Firebase sigue autoridad | Supabase Auth V2 con bootstrap/logout/recovery/confirmación | identidad distinta y cutover ausente | P0 | certificar adapter y cutover |
| Tablas | 23 tablas medidas; foundation pendiente | 31 tablas legacy/partial; sólo 13 comunes | esquema V2 certificado | Production carece tablas V2 clave | P0 | aplicar/revisar paquete certificado y reconciliar |
| RPCs | 53 medidas; muchas sin comportamiento autenticado | 25; faltan 44 RPC V2 | RPCs por capability con RLS | Production no contiene superficie V2 | P0 | certificar RPCs por dominio |
| `product_rules`/`app.getRules` | contrato esperado, live proof incompleto | no evidencia de rules V2 | rules disponibles antes de app | gate central sin prueba remota | P0 | prueba autenticada + capability |
| Profiles/onboarding | perfiles presentes, edades null; elegibilidad no cerrada | tablas V1/legacy; no onboarding V2 completo | identidad registrada + edad/foto/eligibility | datos y contratos divergentes | P0 | bootstrap y política de elegibilidad |
| Photos | dominio estructural presente; 5 buckets; 0 objetos de prueba | 1 bucket `user-media`; sin V2 photo substrate | original privado + blurred derivado + reveal autorizado | storage y comportamiento no equivalentes | P0 | actor QA autenticado, objetos y RPC |
| Temporary avatar | candidato SQL/local, no live | no live | reloj backend y estado 24h | no existe función certificada | P0.5 | decisión owner + función/RLS/expiry |
| Rooms | 6 rooms; no `principal` canónico en medición | no V2 room contract certificado | una sala Principal activa | datos/contrato ausentes | P0 | schema + seed controlado |
| Messages | `messages=0`, 11 columnas sin provenance/reply/client_id | no V2 messages substrate | mensajes + replies/reactions/media + provenance | foundation no aplicada | P0 | migración QA/Production certificada |
| Private chat | contratos frontend, backend no disponible | legacy/partial | request/consent/thread/RLS | capability ausente | P0 | backend y seguridad |
| Requests | UI y contratos, operaciones no disponibles | no V2 RPC | request lifecycle | no backend | P0 | RPC/RLS y estado |
| OPIN posts/comments | export sanitizado local; `opin_comments` ausente en QA medido | no V2 OPIN substrate | posts/comments/provenance/expiry/author snapshot | contenido no importable aún | P0 | aplicar foundation + import plan |
| Notifications | shell/visual parcial | backend no certificado | feed/read-all/detail/links | UI no implica feed seguro | P1/P0 si launch scope | backend/capability |
| Presence/realtime | no comportamiento autenticado certificado | legacy/unknown | presence leases/realtime V2 | sin prueba live | P0 para Chat social | certificar publication/policies |
| Safety | frontend y contratos parciales | RLS/policies históricas, medición incompleta | block/report/moderation con authorization | enforcement no demostrada | P0 | actor tests y RLS |
| Storage policies | artefacto QA estructural | Production no medible por SQL channel; bucket distinto | private original, blurred readable by policy | no parity | P0 | policy proof + signed access |
| Migration ledger | ausente en medición foundation | ausente/legacy | idempotency + provenance | imports no auditables | P0 | ledger y verifier |
| Firebase inventory | cuota bloquea Principal500; auth export no live | Firebase active | Firebase sólo legacy | cutover e inventario incompletos | P0 | export/recovery plan |
| Deployment source | `approved` untracked | root Vercel config V1 | V2 canonical deploy reproducible | source divergence | P0 | release provenance + Vercel runtime |

No se ejecutó reconciliación ni se mutaron proyectos. La matriz separa **estructura**, **comportamiento autenticado** y **provenance de despliegue**; no convierte una tabla existente en certificación funcional.

## 4. Auditoría por producto y rutas

| Área | Estado actual | Empty/error/loading | Mobile/responsive | Production readiness | Blocker principal |
|---|---|---|---|---|---|
| Ahora | visual QA poblado; puertos no disponibles | componentes presentes, datos reales no | visual Phase 1 preservado | BLOCKED | `ahora.getSummary`/rules |
| OPIN | shell y fixtures; backend histórico parcial | estados de UI presentes; comments/backend no | visual congelado | BLOCKED | schema/import/RLS |
| Chat/Sala Principal | geometría certificada; backend no | shell y demo; no live transcript | certificación visual congelada | BLOCKED | rooms/messages/realtime |
| Personas | parity visual Phase 1 | source presente; profile/photo ports unavailable | certificación visual, no data live | PARTIAL | auth/profile/photo |
| Perfil | shell y rutas presentes | edición/foto/onboarding no certificados | responsive source presente | BLOCKED | identity/profile/photo |
| Privados | UI y contratos; `favorite` no inventado | lifecycle no operativo | visual congelado | BLOCKED | private chat contract/RLS |
| Solicitudes | UI parcial | accept/reject/open no backend | responsive source | BLOCKED | request RPC/RLS |
| Notifications | shell visual existente | feed/read-all/detail no live | responsive source | PARTIAL | notification backend |
| Esencias | standalone oculto por decisión | integrado sólo donde corresponde | no launch blocker | DEFERRED | product decision |
| FAQ/públicas | source SEO y shell preservado | contenido informativo, sin soporte falso | source responsive | PARTIAL | deploy provenance |

Rutas públicas y protegidas existen en `v2-integration/approved/src/routes`, pero la condición productiva común es `AUTH/ELIGIBILITY/RULES/BACKEND_READY`; no se declara lista una ruta sólo por renderizar localmente.

## 5. Migración Firebase → Supabase

### Principal500

`V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1.md` documenta `RESOURCE_EXHAUSTED`/429 en Firestore Spark. `principal500_export.json` no existe; cantidad, autores, timestamps, replies y media quedan `UNKNOWN/BLOCKED_BY_QUOTA`. El runner local existe y es idempotente, pero no puede consumir un export inexistente. Esto bloquea la importación histórica, no obliga a migrar cuentas anónimas.

### OPIN histórico

Existe `opin_historical_export_sanitized.json` fuera del repo: 256 posts, 427 comentarios, 28 elementos con PII redacted y 43 quarantined; SHA-256 `2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a`. No hay confirmación de import a QA/Production; `opin_comments` y provenance faltaban en la medición QA. Estado: `PARTIAL`, no certificado.

### Usuarios registrados

La auditoría de identidad confirma compatibilidad técnica potencial de hashes Firebase scrypt a `$fbscrypt$`, pero faltan inventario vivo, mapping UID→UUID autoritativo, trigger/profile bootstrap y prueba QA. Los 16.224 anónimos no se migran como cuentas; los aproximadamente 1.518 registrados sólo deben migrarse si es seguro. Re-register/account recovery es fallback permitido y evita bloquear por rescate histórico, pero **auth cutover sí sigue siendo P0**.

## 6. Foto, privacidad y avatar temporal

- QA de foto: estructura certificada; comportamiento autenticado y storage end-to-end no certificados porque no hubo actor autenticado ni objetos reales de prueba. CSS blur no se considera protección.
- Production: bucket único `user-media`, ausencia de la superficie V2 de buckets/RPCs y policies no medibles completamente; no hay evidencia de original privado + blurred derivado + reveal autorizado.
- Temporary avatar: 50 variantes visibles en frontend/review; backend `public.set_temporary_avatar(p_variant smallint)` aparece sólo en candidato local/QA. No clasificar como `QA_LIVE` ni `PRODUCTION_LIVE`. La política de privados con avatar temporal permanece `OWNER_DECISION_PENDING`.

## 7. Seguridad, secretos y contaminación

Se encontraron nombres de secretos locales (`SUPABASE_SERVICE_ROLE_KEY`, Firebase service account, claves QA) en `.env.local`, `.env.qa-temp.local`, `.env.qa.local.LEGACY_QA_DO_NOT_USE` y `qa-gay-page-firebase-adminsdk.json`; no se imprimieron valores. Están ignorados/no rastreados según la inspección actual, pero el escáner `verify-no-secrets.mjs` no sustituye un inventario de secretos de Vercel ni demuestra ausencia de exposición histórica. Clasificación: `SECRETS_CURRENT_EXPOSURE=LOCAL_SECRET_PRESENT_UNPROVEN_DEPLOYED`, `HISTORICAL_SECRET_RISK=PRESENT/UNKNOWN`.

La recon de Production enumera `advisor_sessions` y `tarot_cards` sólo en Production y `CHACTIVO_SUPABASE_ENVIRONMENTS.json` identifica ese proyecto como de otro producto (generador QR/CRIPQER). La atribución de cada objeto a contaminación CRIPQER es `UNKNOWN`; sí existe riesgo de ownership/schema ambiguity y debe inventariarse antes del cutover. No se borró ni alteró nada.

## 8. Bloqueadores P0 con evidencia obligatoria

### P0-01 — Release provenance / árbol canónico no rastreado

```text
BLOCKER_ID = BLK-RELEASE-01
AREA = Git / release
CLAIM = no se puede demostrar qué fuente canónica se publicaría
EVIDENCE = git ls-files v2-integration/approved = 0; git status = 1038 entradas (1037 antes de este informe); branch integrar-cambios
EXACT_FILE_OR_OBJECT = v2-integration/approved; .git/index; HEAD f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
WHY_IT_BLOCKS_PRODUCTION = no reproducibilidad, revisión ni rollback confiable
DEPENDENCY = selección explícita de release tree y control de escritores
MINIMUM_FIX = incluir/certificar sólo el árbol V2 aprobado y generar release manifest
HOW_TO_VERIFY_AFTER_FIX = git ls-files, clean worktree controlado, hash de release y build reproducible
```

### P0-02 — Backend V2 live ausente/fail-closed

```text
BLOCKER_ID = BLK-LIVE-00
AREA = Supabase/V2 runtime
CLAIM = V2 no tiene backend remoto certificado para la mayoría de capabilities
EVIDENCE = capabilities.json: 107 total, 2 certified, 85 BACKEND_NOT_READY, remoteCertification=false; createUnavailablePorts()
EXACT_FILE_OR_OBJECT = v2-integration/approved/src/contracts/capabilities.json; src/contracts/runtime.ts; src/v2/runtime.tsx
WHY_IT_BLOCKS_PRODUCTION = las rutas protegidas no pueden realizar operaciones de negocio
DEPENDENCY = QA/Production RPC, RLS, storage y capability evidence
MINIMUM_FIX = certificar sólo el scope mínimo de lanzamiento, no habilitar todo por defecto
HOW_TO_VERIFY_AFTER_FIX = actor QA autenticado + probes por capability + evidence hash + remoteCertification=true
```

### P0-03 — Rules/eligibility gate no certificado

```text
BLOCKER_ID = BLK-RULES-01
AREA = auth/eligibility
CLAIM = app.getRules y el gate común pueden bloquear la aplicación completa
EVIDENCE = WithRules()/EligibilityGate envuelven rutas; reglas se leen por puerto y runtime actual es BACKEND_NOT_READY
EXACT_FILE_OR_OBJECT = v2-integration/approved/src/components/v2/views.tsx; src/routes/_app.tsx
WHY_IT_BLOCKS_PRODUCTION = no hay decisión central verificable de edad, foto, onboarding y acceso
DEPENDENCY = product_rules + actor auth + policy/legal copy
MINIMUM_FIX = prueba autenticada de rules/eligibility y estados fail-closed certificados
HOW_TO_VERIFY_AFTER_FIX = login QA, cada transición allow/deny y reload sin fixture DEV
```

### P0-04 — Identity/auth cutover incompleto

```text
BLOCKER_ID = BLK-AUTH-01
AREA = identity
CLAIM = Production sigue Firebase y no tiene cutover V2 Supabase certificado
EVIDENCE = src/config/authProvider.js default firebase; Production recon: VITE_AUTH_PROVIDER ausente, Firebase activo, Supabase consumer no montado
EXACT_FILE_OR_OBJECT = src/config/authProvider.js; V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1.md
WHY_IT_BLOCKS_PRODUCTION = sesiones, bootstrap, logout, recovery y ownership no comparten autoridad V2
DEPENDENCY = Supabase Auth adapter, email confirmation, mapping/fallback y deploy source
MINIMUM_FIX = cutover reversible y probado; fallback explícito para cuentas no migradas
HOW_TO_VERIFY_AFTER_FIX = auth matrix anónimo/registrado/confirmado/expirado + logs sin Firebase authority
```

### P0-05 — Photo privacy no end-to-end

```text
BLOCKER_ID = BLK-PHOTO-01
AREA = photo/privacy/storage
CLAIM = original privado, blurred derivative y reveal autorizado no están certificados en Production
EVIDENCE = QA structural yes pero behavioral/storage no; QA 0 objetos de prueba; Production 1 bucket user-media y faltan V2 photo RPCs
EXACT_FILE_OR_OBJECT = V2_P0_PHOTO_PRIVACY_REVEAL_QA_RECERTIFICATION_R1.md; V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1.md
WHY_IT_BLOCKS_PRODUCTION = riesgo directo de exposición de fotos y de onboarding sin foto
DEPENDENCY = actor autenticado, storage objects, RPC/RLS/policies
MINIMUM_FIX = upload original/blurred + deny/public/reveal tests en QA y Production canónica
HOW_TO_VERIFY_AFTER_FIX = matriz de actores y URLs firmadas; original nunca accesible por anon
```

### P0-06 — Rooms/messages/realtime no listos

```text
BLOCKER_ID = BLK-CHAT-01
AREA = Chat
CLAIM = Chat visualmente aprobado no equivale a conversación operativa
EVIDENCE = QA messages=0 y columnas sin provenance/reply/client_id; Principal no aparece como room canónico; ports unavailable
EXACT_FILE_OR_OBJECT = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1.md; v2-integration/approved/src/contracts/capabilities.json
WHY_IT_BLOCKS_PRODUCTION = no hay mensaje, autoría histórica, reply, presencia ni realtime confiable
DEPENDENCY = foundation schema, migration ledger, Principal500 export, RLS/publication
MINIMUM_FIX = aplicar y certificar sólo Principal + mensajes necesarios; mantener demás rooms inactivas
HOW_TO_VERIFY_AFTER_FIX = dos actores autenticados, send/read/reply/reconnect y author snapshots
```

### P0-07 — OPIN historical/content foundation incompleta

```text
BLOCKER_ID = BLK-OPIN-01
AREA = OPIN
CLAIM = OPIN no tiene schema/import/provenance live suficiente
EVIDENCE = opin_comments ausente en medición QA; export sanitizado local no importado; 43 elementos quarantined
EXACT_FILE_OR_OBJECT = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1.md; V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1.md
WHY_IT_BLOCKS_PRODUCTION = contenido visible no tendría autor histórico, expiración, PII safety ni idempotency demostrables
DEPENDENCY = foundation package, import ledger y revisión de quarantine
MINIMUM_FIX = importar sólo corpus aprobado con dry-run/plan/verifier; no crear usuarios falsos
HOW_TO_VERIFY_AFTER_FIX = counts/SHA, re-run idempotente, PII assertion y author snapshot audit
```

### P0-08 — Safety/RLS/Storage authorization no demostrada

```text
BLOCKER_ID = BLK-SAFETY-01
AREA = safety/RLS
CLAIM = bloqueo, reporte, membership y grants no tienen prueba Production V2 suficiente
EVIDENCE = Production policies/grants no medibles completamente; recon histórica detectó recursion en is_conversation_member y anon rows; QA behavior auth pendiente
EXACT_FILE_OR_OBJECT = V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1.md; photo recertification report
WHY_IT_BLOCKS_PRODUCTION = acceso cruzado, abuso y exposición de datos podrían pasar desapercibidos
DEPENDENCY = actor matrix, RLS/policies, moderation/legal rules
MINIMUM_FIX = pruebas deny-by-default y positive-path por cada dominio crítico
HOW_TO_VERIFY_AFTER_FIX = anon/authenticated/owner/non-owner/moderator matrix y no service_role-only proofs
```

### P0-09 — Deploy V2/Vercel no probado

```text
BLOCKER_ID = BLK-VERCEL-01
AREA = deployment
CLAIM = el config actual apunta a V1 SPA y no demuestra deploy del runtime V2 canónico
EVIDENCE = vercel.json raíz: npm run build/dist/framework vite/SPA rewrite; V2 build es server Nitro/TanStack; approved no rastreado
EXACT_FILE_OR_OBJECT = vercel.json; V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md; v2-integration/approved/package.json
WHY_IT_BLOCKS_PRODUCTION = podría desplegarse V1 o un artefacto distinto al auditado
DEPENDENCY = release provenance, build environment y runtime target
MINIMUM_FIX = configuración Vercel V2 explícita, build/health check y rollback probado
HOW_TO_VERIFY_AFTER_FIX = deployment preview con hash de release, rutas públicas/protegidas y logs runtime
```

### P0-10 — Historical inputs/identity inventory bloqueados

```text
BLOCKER_ID = BLK-HIST-01
AREA = migration
CLAIM = no existe input verificable para Principal500 ni mapping completo de usuarios
EVIDENCE = Firestore 429; principal500_export.json ausente; UID→UUID/trigger/profile no certificados
EXACT_FILE_OR_OBJECT = V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1.md; V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1.md
WHY_IT_BLOCKS_PRODUCTION = historial y cuentas no pueden importarse de forma reproducible
DEPENDENCY = cuota/export aprobado y decisión fallback
MINIMUM_FIX = export con manifest/SHA o declarar scope sin histórico + re-register explícito
HOW_TO_VERIFY_AFTER_FIX = verifier local, counts, duplicate ledger y rollback rehearsal
```

### P0-11 — Legal/privacy/launch ownership no cerrado

```text
BLOCKER_ID = BLK-LEGAL-01
AREA = legal/product trust
CLAIM = copy/policies de edad, privacidad, retención, reportes y contacto no tienen certificación final de lanzamiento
EVIDENCE = reportes de blockers mantienen owner/legal rows abiertos; temporary-avatar private policy = OWNER_DECISION_PENDING
EXACT_FILE_OR_OBJECT = V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md; V2_TEMPORARY_AVATAR_SELECTION_CONTRACT_R1.md
WHY_IT_BLOCKS_PRODUCTION = no se puede declarar un scope seguro con promesas no aprobadas
DEPENDENCY = owner + counsel + backend enforcement
MINIMUM_FIX = decisiones firmadas y copy/behavior alineados; no inventar soporte humano ni recuperación
HOW_TO_VERIFY_AFTER_FIX = checklist legal/product con evidencia de cada copy y enforcement
```

## 9. P0.5, P1 y P2 — sin inflar el P0

### P0.5 / excepciones controladas

1. Ejecutar autenticado QA para foto y storage; no convertir `service_role` en prueba de usuario.
2. Resolver export Principal500 o declarar explícitamente que launch no incluye histórico.
3. Importar OPIN sólo después de foundation/ledger y revisión de quarantined PII.
4. Resolver temporary-avatar backend/expiry y la decisión de privados antes de activar la capacidad.
5. Migración transparente de usuarios registrados sólo si no retrasa; fallback re-register documentado.
6. Confirmación final de scope/legal y operador de rollback.

### P1 post-launch controlado

- notificaciones completas y analytics;
- presencia avanzada y rooms adicionales;
- private chat de mayor profundidad, spam tooling y soporte/tickets;
- álbum/edición avanzada y recovery UX una vez exista backend;
- Cripqer ownership inventory y limpieza de esquema sólo con autoridad explícita;
- performance/observability y lint/test runner fuera de EPERM.

### P2 / V2.1

- Esencias standalone y activación de OPIN sólo tras decisión de producto/backend;
- Chat-as-Product-Brain completo (recomendación/orquestación futura);
- monetización/advanced surfaces;
- micro-polish visual no asociado a seguridad, confianza o conversión;
- rooms históricas adicionales y migración masiva más allá del mínimo.

## 10. Matriz de decisión de producción

| AREA | READY | PARTIAL | BLOCKED | UNKNOWN | P0 | EVIDENCE |
|---|---:|---:|---:|---:|---|---|
| Git |  |  | X |  | YES | 1038 dirty (1037 antes del informe); approved tracked 0 |
| Frontend |  | X |  |  | YES | canonical source + unavailable ports |
| Build |  |  | X |  | YES | Bun missing; canonical build unproven |
| Tests |  |  | X |  | YES | Vitest spawn EPERM |
| Auth |  |  | X |  | YES | Firebase active / V2 auth unavailable |
| Profiles |  |  | X |  | YES | onboarding/photo/profile ports absent |
| Onboarding |  |  | X |  | YES | age/eligibility not certified |
| Photo |  |  | X |  | YES | QA behavior/storage partial; prod substrate absent |
| Temporary Avatar |  |  | X |  | P0.5 | candidate only |
| Personas |  | X |  |  | YES | visual only |
| Ahora |  |  | X |  | YES | getSummary unavailable |
| Chat |  |  | X |  | YES | rooms/messages/realtime unavailable |
| Private Chat |  |  | X |  | YES | lifecycle/RLS unavailable |
| Requests |  |  | X |  | YES | request ops unavailable |
| OPIN |  |  | X |  | YES | foundation/import not live |
| Notifications |  | X |  |  | P1 | shell, backend absent |
| Safety |  | X |  |  | YES | frontend partial, enforcement not certified |
| RLS |  |  |  | X | YES | Production SQL/policies not fully measurable |
| Storage |  |  | X |  | YES | QA partial / prod mismatch |
| Realtime |  |  | X |  | YES | no live proof |
| Firebase migration |  | X |  |  | P0.5 | quota/inventory blocked |
| Principal500 |  |  | X |  | YES if historical launch scope | export absent |
| Historical OPIN |  | X |  |  | YES if OPIN launch scope | sanitized local only |
| Registered users migration |  | X |  |  | P0.5 | fallback allowed, mapping missing |
| Legal |  |  | X |  | YES | owner/counsel rows open |
| Privacy |  |  | X |  | YES | photo/retention enforcement partial |
| Moderation |  | X |  |  | YES | reports/blocks not live-certified |
| SEO |  | X |  |  | NO | public routes/metadata source present; deploy unproven |
| Vercel |  |  | X |  | YES | root V1 config/divergence |
| Domain |  |  |  | X | YES | target/health proof not supplied |
| Production Supabase |  |  | X |  | YES | legacy/partial, lacks V2 RPCs |
| Secrets |  |  |  | X | YES | local secret files; deployed inventory unknown |
| Analytics |  | X |  |  | P1 | not launch-critical core but incomplete |
| Public Switch |  |  | X |  | YES | 28 switch blockers pending in registry |

**Totales:** `TOTAL_AREAS_AUDITED=34`, `READY_AREAS=0`, `PARTIAL_AREAS=9`, `BLOCKED_AREAS=22`, `UNKNOWN_AREAS=3`.

## 11. Top 10 real production blockers (orden de dependencia)

1. Release provenance: canon V2 no rastreado y worktree no reproducible.
2. Backend V2 live/capabilities: runtime fail-closed y `remoteCertification=false`.
3. Rules + eligibility + onboarding: gate común sin prueba autenticada.
4. Identity cutover: Production Firebase, no Supabase V2 authority.
5. Photo privacy/storage: original/blur/reveal no end-to-end.
6. Chat foundation: Principal/messages/realtime/author snapshots no aplicados/certificados.
7. OPIN foundation/import: comments/provenance/ledger e histórico no live.
8. Safety/RLS/moderation: authorization y grants no demostrados en Production.
9. Vercel/deploy: config raíz V1, destino V2 no probado.
10. Launch ownership/legal + historical inputs: Firestore quota, identity inventory y decisiones pendientes.

## 12. Minimum safe launch scope

`MINIMUM_SAFE_LAUNCH_DEFINED=YES`, pero no está listo para activar. El mínimo razonable debe incluir:

1. Un release tree V2 único, rastreado, hasheado y desplegable con rollback.
2. Supabase Production V2 canónico, con auth/session, `product_rules`, onboarding/eligibility y profile bootstrap autenticados.
3. Requisito de identidad/foto y privacidad real: original privado, blurred derivado, reveal autorizado, storage/RLS verificables.
4. Un único room `Principal` operativo con mensajes, author snapshot histórico, send/read/reconnect y realtime; demás rooms inactivas.
5. OPIN sólo si schema, comments, PII sanitizer, provenance, expiry, ledger y corpus aprobado están aplicados; si no, ocultar OPIN del switch.
6. Safety mínimo: block/report/permissions y deny-by-default probados con actores anon/authenticated/owner/non-owner.
7. Legal/copy/age/retention y rollback aprobados por owner/counsel.
8. Deployment V2 y smoke checks públicos/protegidos. Nada de fixtures en Production.

Todo lo que no cumpla este mínimo debe permanecer oculto o ir a V2.1, no maquillarse como capability disponible.

## 13. Critical path y parallelization plan

`CRITICAL_PATH_DEFINED=YES`:

`release provenance → QA/Production V2 substrate → rules/auth/eligibility → photo privacy → Principal/messages/realtime → safety/RLS → OPIN (si entra al scope) → Vercel cutover → authenticated smoke → owner switch`.

`PARALLELIZATION_PLAN_DEFINED=YES`:

| OWNER/AGENT | TASK | DEPENDENCY | MUTATION_TARGET | RISK | ESTIMATED_COMPLEXITY | BLOCKS_NEXT |
|---|---|---|---|---|---|---|
| AGENTE 1 | QA/Production capability and RLS evidence | access/actor | QA/Production only after approval | high | HIGH | YES |
| AGENTE 2 | Auth identity cutover + fallback plan | owner policy | auth adapter/contracts | high | HIGH | YES |
| AGENTE 3 | Photo/storage/privacy actor matrix | auth + buckets | QA then Production | high | HIGH | YES |
| CODEX | release provenance, frontend source audit, deploy manifest/readiness docs | owner chooses tree | report/release metadata only | medium | MEDIUM | YES |
| OWNER | legal copy, private-with-avatar decision, launch scope, Vercel target | evidence from agents | product/config approvals | high | MEDIUM | YES |

Control de escritores: ningún agente debe modificar simultáneamente la misma superficie de `v2-integration/approved`; este gate no abrió escritores.

## 14. Required final report

```text
GATE = V2_MASTER_EXTREME_PREPRODUCTION_READINESS_AUDIT_R1
PHYSICAL_REPO_PATH = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
BRANCH = integrar-cambios
HEAD = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
DIRTY = YES (1038 porcelain entries; 1037 before this report artifact)
CANONICAL_FRONTEND_CONFIRMED = YES (exists; NOT tracked by Git)
TOTAL_AREAS_AUDITED = 34
READY_AREAS = 0
PARTIAL_AREAS = 9
BLOCKED_AREAS = 22
UNKNOWN_AREAS = 3
P0_BLOCKERS = 11 grouped blockers
P0_5_BLOCKERS = 6 controlled-exception items
P1_ITEMS = 6 grouped items
P2_ITEMS = 5 grouped items
OWNER_DECISIONS = 4
COUNSEL_DEPENDENCIES = 3
QA_CURRENT_STATE = PARTIAL; 23 tables / 53 RPC measured in latest recon; migration foundation not applied; photo behavior/storage not end-to-end certified
PRODUCTION_CURRENT_STATE = LEGACY/PARTIAL; Firebase identity; 31 tables / 25 RPC / 1 bucket; missing V2 RPC substrate
CHAT_OPIN_FOUNDATION = PARTIAL / NOT_CERTIFIED
TEMP_AVATAR_BACKEND = BLOCKED_CANDIDATE_ONLY
PRINCIPAL500_MIGRATION = BLOCKED_BY_FIRESTORE_QUOTA
OPIN_MIGRATION = PARTIAL_SANITIZED_EXPORT_NOT_LIVE
REGISTERED_USERS_MIGRATION = BLOCKED_INPUTS_WITH_RE_REGISTER_FALLBACK
AUTH_PRODUCTION_READY = NO
PHOTO_PRIVACY_READY = PARTIAL_QA_ONLY_NOT_PROD
RLS_READY = UNKNOWN_PRODUCTION / PARTIAL_QA
STORAGE_READY = NO_PROD / PARTIAL_QA
SAFETY_MINIMUM_READY = NO
FRONTEND_READY = PARTIAL (visual/source present; runtime unavailable)
BUILD_READY = UNPROVEN / ENVIRONMENT_BLOCKED
TESTS_READY = ENVIRONMENT_BLOCKED (spawn EPERM)
GIT_RELEASE_READY = NO
VERCEL_V2_READY = NO
SEO_CUTOVER_READY = PARTIAL
SECRETS_CURRENT_EXPOSURE = LOCAL_SECRET_PRESENT_UNPROVEN_DEPLOYED
HISTORICAL_SECRET_RISK = PRESENT/UNKNOWN
MINIMUM_SAFE_LAUNCH_DEFINED = YES
CRITICAL_PATH_DEFINED = YES
PARALLELIZATION_PLAN_DEFINED = YES
PUBLIC_SWITCH_READY = NO
FINAL_VERDICT = PRODUCTION_NOT_READY
```

## 1. SI QUISIÉRAMOS PUBLICAR HOY, QUÉ NOS LO IMPIDE

Nos lo impiden once blockers agrupados y demostrados: no hay release tree V2 rastreado/reproducible; el backend V2 remoto no está certificado y el runtime falla cerrado; rules/eligibility/auth siguen sin cutover; Production continúa con Firebase y esquema legacy; foto/privacy/storage no tienen prueba end-to-end; Chat/Principal/messages/realtime no están operativos; OPIN histórico no está aplicado; safety/RLS no está demostrada; el config de Vercel apunta a V1; y faltan inputs/decisiones legales para declarar un switch seguro. El test Vitest bloqueado por `spawn EPERM` es además una limitación de verificación, no una aprobación.

## 2. QUÉ HARÍA PRIMERO

Primero congelaría un árbol V2 único y rastreado; después certificaría en QA, por actores autenticados, rules/auth/onboarding/photo/RLS; luego cerraría el mínimo de Chat Principal y decidiría si OPIN entra o queda oculto. Sólo con esa evidencia cerraría el manifest de release, probaría build/deploy V2 en preview, ejecutaría smoke autenticado y pediría al owner el switch reversible. No intentaría resolver primero microgaps visuales ni rescatar todas las cuentas históricas.

## 3. QUÉ MANDARÍA A V2.1

Mandaría Esencias standalone, OPIN activation/backend avanzado, rooms adicionales, Chat-as-Product-Brain completo, recovery/soporte avanzado, notificaciones profundas, álbum/monetización, analytics/performance y micro-polish visual. También mandaría la migración transparente de usuarios registrados si el fallback re-register es aceptado y el Principal500 si el lanzamiento puede empezar sin histórico, siempre documentando la decisión.

## 4. QUÉ TRABAJOS PUEDEN EMPEZAR AHORA MISMO EN PARALELO

AGENTE 1 puede preparar probes autenticados y la matriz RLS/capabilities sin mutar; AGENTE 2 puede cerrar el mapping de identidad y fallback de re-registro; AGENTE 3 puede preparar la matriz de photo/storage y casos de actor; CODEX puede mantener el manifest de release, reconciliar documentos y verificar que ningún fixture/legacy tree entre al artefacto; OWNER puede decidir scope, copy legal, privacidad, privados con avatar temporal y destino Vercel. Todos deben conservar `FROZEN_100`, no escribir sobre la misma superficie y no ejecutar mutaciones hasta aprobación explícita.

**VEREDICTO FINAL: `PRODUCTION_NOT_READY`**

STOP.
