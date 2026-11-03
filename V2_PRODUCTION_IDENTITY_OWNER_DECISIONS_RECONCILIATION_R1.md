# V2_PRODUCTION_IDENTITY_OWNER_DECISIONS_RECONCILIATION_R1

**Gate:** `V2_PRODUCTION_IDENTITY_OWNER_DECISIONS_RECONCILIATION_R1`
**Rol:** `AGENTE_2_MORADO` · `IDENTITY_ARCHITECTURE_GOVERNANCE`
**Modo:** `READ_ONLY_DOCUMENTATION_ONLY`
**Fecha:** 2026-10-30 · **Repo:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**Frontend canónico:** `v2-integration/approved` (contrato `2.0.0-design.2`)

**Entradas leídas:** `V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1.md`, `V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_R1.md`, `V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_PACKET_R1.md`, `CHACTIVO_SUPABASE_ENVIRONMENTS.json`, `V2_SUPABASE_PROJECT_SLOT_READONLY_INVENTORY_R1.md`, `CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1.md`, `CHACTIVO_V2_UNIFIED_ARCHITECTURE_MIGRATION_AUDIT.md`, `V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1.md`, `V2_COMMUNITY_NORMS_DRAFT_R1.md`, `V2_TERMS_OF_USE_DRAFT_R1.md`, `V2_LEGAL_PACKAGE_CONSOLIDATED_R2.md`, `V2_LEGACY_FORGOTTEN_FEATURES_OWNER_PACKET_R1.md`, `V2_AUTH_SESSION_QA_EXECUTION_PLAN_R1.md`, `V2_COOKIES_RETENTION_ACCOUNT_DELETION_RECONCILIATION_R1.md`, `CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md`, `CH01_A5_2_B4_FINAL_HARDENING_REPORT.md`, `CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md`, `capabilities.json`, `src/v2/auth/*`, `supabase/migrations/202608270001_identity_profiles.sql`.

---

## §0 Método, límites y cumplimiento

Este documento **no decide nada y no pide cuatro decisiones nuevas**. Ordena qué de `O-01..O-04` sigue realmente abierto, qué ya decidió el owner, qué es de ingeniería y qué es operación de corte. Cuando una decisión previa resuelve la pregunta, se marca `ALREADY_DECIDED` y **no se vuelve a preguntar**.

**Clases usadas (definiciones del packet consolidado, §0.3, adoptadas aquí sin reinterpretarlas):**

| Clase | Qué es | Quién resuelve |
|---|---|---|
| `OWNER_DECISION` | Dos o más comportamientos **vivos** e incompatibles, sin decisión previa; no hay criterio técnico que elija | Daniel |
| `ENGINEERING_DECISION` | Decisión sobre **cómo**, no sobre **qué**; no cambia comportamiento visible ni política | ingeniería / Agent 2 |
| `TECHNICAL_DERIVATION` / `OPERATIONAL_CUTOVER_DECISION` | Consecuencia obligada de decisiones cerradas, o mecánica de la ventana de corte | ingeniería / operación |
| `OWNER_DATA` | Hecho que sólo el owner tiene, sin opciones A/B/C | Daniel, como dato |
| `LEGAL_COUNSEL` | Depende de una norma, no de una preferencia | revisión jurídica |

**Prohibiciones cumplidas:** `sql_execution` 0 · `qa_mutation` 0 · `production_mutation` 0 · `auth_user_changes` 0 · `env_changes` 0 · `approved_changes` 0 · `backend_changes` 0 · `deploy` 0 · `git_add`/`commit`/`push` 0 · `reopen_owner_decisions` 0 · `invent_owner_decisions` 0.

**Congelado respetado sin tocarlo:** `RE_REGISTER_IN_V2` · `PASSWORD_MIGRATION_FORBIDDEN` · `SUPABASE_AS_V2_IDENTITY_AUTHORITY` · `NO_FAKE_IDENTITY_EQUIVALENCE` · `NO_ACTIVE_ANONYMOUS_PARTICIPATION` · `STAGE1_R5` · `ASSISTANT_PRODUCT_TRUTH_ALIGNMENT`.

**Límite declarado:** no hay canal DDL de Production (`SUPABASE_ACCESS_TOKEN`/`PGPASSWORD` ausentes) ni se ejecutó SQL. Todo lo que depende de catálogos reales sigue `UNKNOWN` y se traslada a §8 como preflight no autorizado. No se consultó Firebase.

---

## §1 Reconciliación `O-01` … `O-04`

### `O-01` · Usuarios Supabase preexistentes en Production

| Campo | Contenido |
|---|---|
| **EXACT_QUESTION** | ¿Autorizas que las 4 cuentas de `auth.users` de Production queden **intocables y sin uso** —ni borradas, ni migradas, ni adoptadas, ni usadas como pruebas— aceptando que quien se registre con uno de sus correos recibirá un error genérico sin explicación? |
| **WHY_IT_EXISTS** | El candidato de corte deja `RE_REGISTER` como única vía de alta. Si una de esas 4 cuentas ocupa un correo, GoTrue responde `user_already_exists` y `mapAuthFailure` lo traduce a **`INVALID_INPUT`** — indistinguible de «contraseña débil». El usuario no sabe que existe una cuenta previa y no hay canal de soporte operativo (`S-01` sigue pendiente). |
| **EXISTING_OWNER_DECISION** | **Ninguna decisión del owner nombra a estos usuarios.** Lo que sí está decidido y los cubre por regla: `RE_REGISTER_IN_V2`, `PASSWORD_MIGRATION_FORBIDDEN`, `NO_FAKE_IDENTITY_EQUIVALENCE`; y el mandato de este gate `DO_NOT_DELETE / DO_NOT_MODIFY / DO_NOT_LOGIN / DO_NOT_ASSUME_IDENTITY / DO_NOT_USE_AS_TEST_USERS`. `S-01` (canal para quien no puede iniciar sesión) es una decisión **abierta del owner** que absorbería el caso de colisión en la parte de atención, no en la de identidad. |
| **EVIDENCE** | Recon §5 y §7.6. Auditoría unificada §6 (`CHACTIVO_V2_UNIFIED_ARCHITECTURE_MIGRATION_AUDIT.md:776`): «Auth tiene **4 usuarios: 2 email y 2 anónimos**, todos con profiles». `supabase-auth-session.ts` (`mapAuthFailure`): `user_already_exists`/`email_exists` → `INVALID_INPUT`. Certificación `CH01_B01` del 2026-10-20: `authUsers: 1`. |
| **CONFLICT** | **Sí, documental y sin resolver:** dos artefactos del mismo día (2026-10-20) dicen cosas distintas del mismo proyecto — la auditoría unificada cuenta **4** (2 email + 2 anónimos) y la certificación `CH01_B01` cuenta **1**. El recon del 2026-10-30 mide **4**. La composición (2+2) sólo está atestiguada por la auditoría. Ningún conflicto con decisiones del owner. |
| **ACTUAL_STATUS** | **`OWNER_DECISION_REQUIRED`** — una sola, binaria. El *tratamiento* ya está fijado por reglas (preservar, no tocar); lo único que falta del owner es la **aceptación** de dejar intocables cuentas de personas que no sabemos quiénes son, con el efecto de colisión descrito. Si responde que ninguna es suya, la respuesta operativa es `PRESERVE_UNTOUCHED` y no queda nada abierto. |

**Lo que NO se pregunta y por qué:** no se pregunta «¿se borran?» (prohibido por el gate y por el mandato de no adopción), ni «¿se migran?» (`migrate_legacy_users: FORBIDDEN`), ni «¿se usan para QA?» (`DO_NOT_USE_FOR_QA`). Ninguna de esas es una decisión viva.

**Consecuencia de composición (nueva, no estaba en el candidato):** si de verdad son **2 anónimos + 2 email**, dos de esas cuentas son huéspedes. Por `NO_ACTIVE_ANONYMOUS_PARTICIPATION` y `guest = NOT_NEEDED_V2`, un huésped nunca puede ser elegible en V2 (`is_guest = true` ⇒ `anonymous_denied`). Su valor de riesgo baja a cero para el producto y su valor de evidencia sube: son resto de pruebas.

---

### `O-02` · «Proyecto compartido» vs «slot»

| Campo | Contenido |
|---|---|
| **EXACT_QUESTION** | ¿El Auth de V2 se monta en el proyecto canónico de Production (`uvggszuvxdrdbaaedqyr`, que ya guarda los datos de V1) o se abre un proyecto Supabase nuevo y dedicado a identidad? |
| **WHY_IT_EXISTS** | El candidato levantó la pregunta por radio de impacto: montar Auth en el mismo proyecto mezcla, en una sola instancia, la identidad nueva de V2 con los datos existentes de V1. |
| **EXISTING_OWNER_DECISION** | **`V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`** (`CHACTIVO_SUPABASE_ENVIRONMENTS.json`, `source_of_truth: true`, `updated_at: 2026-10-28`): `production_project_count_for_chactivo: 1`, `creating_new_qa: FORBIDDEN`, Production `uvgg…` con `DO_NOT_DELETE / DO_NOT_PAUSE / DO_NOT_REPURPOSE`, QA `lbabocn…`. Y `V2_SUPABASE_PROJECT_SLOT_READONLY_INVENTORY_R1`: `SAFE_SLOT_RELEASE_CANDIDATES = 0`. |
| **EVIDENCE** | El esquema V2 hace **imposible** la opción de dos proyectos: `profiles.id uuid primary key references auth.users(id) on delete cascade` (`supabase/migrations/202608270001_identity_profiles.sql:8`) es una FK **en la misma base**. Un Auth en otro proyecto no puede satisfacerla sin duplicar todo el esquema de V1 + V2 en el proyecto nuevo. Además `is_eligible`, `onboarding_*` y `photo_*` leen `profiles` por `auth.uid()`: la identidad y los datos tienen que vivir en la misma instancia. |
| **CONFLICT** | **Ninguno con decisiones.** Sí una etiqueta desactualizada: `R-13` (`V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1.md:255`) apunta `NEXT_GATE = V2_PRODUCTION_IDENTITY_MIGRATION_R1`, nombre que quedó superado por el gate de diseño del candidato. Es una etiqueta, no una decisión. |
| **ACTUAL_STATUS** | **`ALREADY_DECIDED`** — la topología es «un solo proyecto de Production para Chactivo», ya aprobada y con protección. La opción de un proyecto dedicado está **forbidden por la decisión canónica** y, además, **ruled out técnicamente** por la FK. No es una pregunta para el owner: es una derivación. |

---

### `O-03` · Invitados / anónimos

| Campo | Contenido |
|---|---|
| **EXACT_QUESTION** | ¿Qué pasa con los invitados y con la participación anónima en V2? |
| **WHY_IT_EXISTS** | V1 usa `signInAnonymously`; `AuthSession.status` incluye `anonymous_denied`; los invitados legacy existen en Firebase y (según la auditoría) hay 2 cuentas anónimas en el Auth de Supabase. |
| **EXISTING_OWNER_DECISION** | **`NO_ACTIVE_ANONYMOUS_PARTICIPATION`** (congelada en este gate) y su cadena de aplicación: `guest = NOT_NEEDED_V2` en `capabilities.json` (`available: false`); `V2_COMMUNITY_NORMS_DRAFT_R1.md:51` «Sólo personas con cuenta. No hay acceso como invitado, no hay chat para visitantes, no hay participación anónima»; `V2_TERMS_OF_USE_DRAFT_R1.md:63` y `V2_LEGAL_PACKAGE_CONSOLIDATED_R2.md:816 / :1792` §2.7 «No hay acceso como invitado»; `V2_LEGACY_FORGOTTEN_FEATURES_OWNER_PACKET_R1.md:400` «La decisión vigente de V2 es **no hay participación anónima activa**». |
| **EVIDENCE** | `V2_AUTH_SESSION_QA_EXECUTION_PLAN_R1.md:118`: `anonymous_denied` ⇐ sesión con `is_guest = true` vía `profiles.is_guest`. `is_eligible` exige `is_guest = false`. `handle_new_user_profile()` copia `is_anonymous → is_guest`. `firebaseRuntime` también es `NOT_NEEDED_V2`. |
| **CONFLICT** | **Ninguno.** La única tensión es operativa y pertenece a V1, no a V2: mientras V1 se sirva, sus invitados siguen existiendo con Firebase; ese acceso **no se traduce** a V2 y no se promete. |
| **ACTUAL_STATUS** | **`ALREADY_DECIDED`** — **no se vuelve a preguntar.** No hay opción A/B viva: `guest` no está en el contrato como operación disponible y los textos legales ya publican la ausencia de invitado. |

---

### `O-04` · Altas durante la ventana de corte

| Campo | Contenido |
|---|---|
| **EXACT_QUESTION** | Durante el corte de identidad (aplicación del backend en Production + cambio de build servido), ¿el registro sigue abierto con normalidad, se congela temporalmente, se abre una ventana de mantenimiento o se activa por etapas? |
| **WHY_IT_EXISTS** | El corte toca `auth.users` + `profiles` (trigger `on_auth_user_created_profile`) mientras hay usuarios reales. Un alta en ese intervalo escribe en el sistema que se está moviendo, y el rollback no puede borrarla. |
| **EXISTING_OWNER_DECISION** | **La clase del bloqueante ya está asignada:** `R-13` (`V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1.md:255-266`) lo declara `OWNER = Ingeniería (+ ejecución manual del owner sobre Production)` y `BLOCKER_CLASS = ENGINEERING_BLOCKER`. **Y el mecanismo ya está autorizado:** `CH01_A5_2_B4_FINAL_HARDENING_REPORT.md` (§3) hizo autorizar el modo **full-freeze** (guard `a52_freeze_block_profile_insert` + revokes de esquema, ventana de 15 min, lecturas API bloqueadas <3 min), y `CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md:73-76` confirma que la autorización del modo y del runbook **sigue vigente**. |
| **EVIDENCE** | No existe modo mantenimiento ni kill-switch en runtime (`CH01_A5_2_AUTHORIZED_STEP2_PREFLIGHT_REPORT.md:329`); el único freeze real es build/deploy controlado o revocación en ventana (`CH01_A5_2_B4_WRITE_FREEZE_MECHANISM.md`). No hay ninguna decisión de owner que fije «registro abierto vs invitación»: el contrato `auth.signUp` no tiene campo de invitación ni token, así que el alta es **abierta por contrato**. |
| **CONFLICT** | **No.** La regla de este gate («no crear downtime ni freeze real») es compatible con el mecanismo ya autorizado: se usa **sólo si hace falta**, es reversible y su reverso está probado (12/12 local). |
| **ACTUAL_STATUS** | **`OPERATIONAL_CUTOVER_DECISION`** — ingeniería/operación, no owner. Base: **registro normal** (alta abierta, sin novedad), **activación por etapas** mediante el gate de capacidades (que ya es el mecanismo real del producto), y **freeze temporal sólo** con el modo full-freeze ya autorizado. No se inventa un cuarto modo ni se pide aprobación de algo ya aprobado. |

---

### §1.5 · Cuadro del recuento

| ID | Pregunta | Estado | Quién |
|---|---|---|---|
| `O-01` | Las 4 cuentas preexistentes | **`OWNER_DECISION_REQUIRED`** | Daniel |
| `O-02` | Proyecto compartido vs slot | **`ALREADY_DECIDED`** (`V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`) | — |
| `O-03` | Invitados / anónimos | **`ALREADY_DECIDED`** (`NO_ACTIVE_ANONYMOUS_PARTICIPATION`) | — |
| `O-04` | Altas durante la ventana | **`OPERATIONAL_CUTOVER_DECISION`** | ingeniería/operación |

`CLOSED_DECISIONS_REOPENED = 0`. `NEW_OWNER_DECISIONS_CREATED = 0` (la única viva es la de `O-01`, que ya existía como pregunta en el candidato, ahora **reducida** a un sí/no).

---

## §2 `PREEXISTING_SUPABASE_USERS` — paquete de la única decisión

### §2.1 Riesgo exacto

1. **Colisión silenciosa.** Un correo ocupado por una de las 4 cuentas produce `user_already_exists` → `INVALID_INPUT`. El mapa de errores no revela existencia de cuenta **por diseño** (comentario en `mapAuthFailure`), así que la persona ve un error de validación y no tiene a quién escribir mientras `S-01` siga pendiente.
2. **Atribución imposible.** No se sabe quiénes son, ni si están activas, ni si alguna pertenece al owner. `DO_NOT_ASSUME_OWNER` prohíbe atribuirlas.
3. **Contradicción de conteos.** 1 (certificación 2026-10-20) vs 4 (auditoría 2026-10-20 y recon 2026-10-30). Cualquier tratamiento que dependa del número exacto hoy es especulativo.
4. **Datos personales de terceros.** Leer sus correos para «reservarlos» sería acceder a datos de personas no identificadas; no está autorizado y no se hace.
5. **No hay riesgo de privilegio.** Ninguna de esas cuentas tiene membresía (`staff_memberships` no existe); crear V2 no les da autoridad.

### §2.2 Opciones y consecuencias

| Opción | Qué implica | Consecuencia | Veredicto |
|---|---|---|---|
| **A · Preservar sin tocar** | 0 lecturas, 0 escrituras, 0 logins. Error genérico en colisión. El canal para el afectado depende de `S-01` | Ningún dato de tercero se toca; el afectado queda sin explicación mientras `S-01` no se resuelva | **Recomendada** |
| **B · Identificar y contactar a los dueños** | Leer correos, escribirles, pedirles que confirmen o migren | Acceso a datos personales no autorizado; promesa de continuidad que `RE_REGISTER` prohíbe; trabajo de soporte inexistente | No |
| **C · Borrar las 4** | Liberar correos | Prohibido por el mandato; destruye evidencia; puede afectar a personas reales | No |
| **D · Adoptarlas como cuentas V2** | Reutilizar sesiones existentes | Prohibido (`adopt_existing_supabase_users: FORBIDDEN`); produciría equivalencia de identidad falsa | No |

### §2.3 Default seguro recomendado

**`PRESERVE_UNTOUCHED`** — es también el default exigido por este gate. La decisión del owner es **una confirmación**, no una elección entre cuatro caminos: *«ninguna de esas 4 cuentas es mía ni la voy a reclamar; quedan intocables y su colisión se atiende cuando `S-01` exista»*. Si el owner responde que **alguna es suya**, no cambia el tratamiento (sigue intocable); sólo añade el dato que hoy falta.

---

## §3 `ANONYMOUS_GUEST_RECONCILIATION`

**Resultado: `ALREADY_DECIDED`.** Cadena completa de evidencia en §1 (`O-03`). La pregunta «¿qué hacemos con los invitados?» está resuelta por cuatro documentos y por el contrato, y **no se vuelve a preguntar**.

Residual operativo, que **no es decisión**:

| Residual | Tratamiento |
|---|---|
| Invitados vivos en Firebase (V1) | Viven mientras V1 se sirva. No se migran, no se traducen, no se les promete acceso V2 |
| 2 cuentas anónimas en el Auth de Supabase (si la composición de la auditoría es correcta) | Cubiertas por `O-01`: intocables, `is_guest = true` ⇒ nunca elegibles por `is_eligible` |
| `signInAnonymously` en el código V1 | Se queda en V1; `firebaseRuntime` y `guest` son `NOT_NEEDED_V2` |
| Copy | Ya publicado en normas y términos; no requiere trabajo nuevo |

---

## §4 `PROJECT_SLOT_DECISION` — qué significa exactamente

**Aclaración previa:** «slot» no es un término del producto. Significa *un proyecto Supabase adicional*, y el plan actual tiene **2 activos** para Chactivo y **0 candidatos seguros** de liberación (`V2_SUPABASE_PROJECT_SLOT_READONLY_INVENTORY_R1`, `SAFE_SLOT_RELEASE_CANDIDATES = 0`). «Proyecto compartido» significa *usar el proyecto canónico de Production para una pieza más* (hoy ya guarda datos; pasaría a guardar también la identidad de V2).

### §4.1 Opción A — identidad en el proyecto canónico `uvgg…`

| Dimensión | Contenido |
|---|---|
| **Qué es** | El Auth de V2 vive en el mismo proyecto Supabase que los datos de V1 y V2 |
| **Beneficios** | FK `profiles.id → auth.users(id)` se satisface sin mover nada · `is_eligible`/`onboarding_*`/`photo_*` leen `profiles` por `auth.uid()` en la misma instancia · cero proyectos nuevos · cero coste · rollback = redeploy + `A8` |
| **Riesgos** | Un incidente de Auth afecta también a los datos · los 4 usuarios preexistentes quedan en el mismo espacio (**`O-01`**) · cualquier `REVOKE` de esquema durante un freeze afecta lecturas de V1 en esa ventana (<3 min) |
| **Coste** | **0** (plan actual) |
| **Efecto en migración** | Ninguno: no se mueve nada; se añaden objetos |
| **Efecto en rollback** | **Redeploy** del build anterior + script `A8`; V1 nunca deja de funcionar porque las 25 funciones y 18 tablas V1 no se tocan |

### §4.2 Opción B — proyecto nuevo y dedicado a identidad

| Dimensión | Contenido |
|---|---|
| **Qué es** | Un tercer proyecto Supabase que sólo aloja Auth (y quizá esquema nuevo) |
| **Beneficios** | Aislamiento de incidentes de Auth · los 4 usuarios preexistentes quedan fuera del espacio nuevo |
| **Riesgos** | **No resuelve nada del producto**: el esquema V2 exige `profiles.id → auth.users(id)` en la misma base; habría que duplicar `profiles`, onboarding, foto, chat, requests, notificaciones… y con ello **dos identidades**, que es exactamente la convivencia que el gate prohíbe |
| **Coste** | Plan superior (decisión de negocio) **o** apagar otro producto (`codigos qr`): `SAFE_SLOT_RELEASE_CANDIDATES = 0` |
| **Efecto en migración** | Rehacer el sustrato en un proyecto vacío y mantener dos proyectos sincronizados: trabajo mayor que el corte completo |
| **Efecto en rollback** | Dos rollbacks posibles y descoordinados: el peor escenario para una ventana |
| **Veredicto** | **Ruled out** por la decisión canónica (`production_project_count_for_chactivo: 1`) **y** por la FK. No es una opción cara: es una opción arquitectónicamente inválida |

### §4.3 Recomendación

**Opción A**, sin condiciones adicionales. No requiere autorización nueva: ya está decidida y ya está protegida (`DO_NOT_DELETE / DO_NOT_PAUSE / DO_NOT_REPURPOSE`). `NO_IMPLEMENTATION`.

---

## §5 `CUTOVER_SIGNUP_WINDOW`

Cuatro modos posibles y su estado real:

| Modo | Qué es | ¿Existe hoy? | Veredicto |
|---|---|---|---|
| `normal_registration` | El alta sigue abierta antes, durante y después; sólo cambia qué build se sirve y qué capacidades están certificadas | Sí (alta abierta por contrato: `auth.signUp` sin invitación) | **Base por defecto** |
| `temporary_registration_freeze` | Bloquear altas durante la ventana | Mecanismo **diseñado y autorizado** (guard `a52_freeze_block_profile_insert` + revokes; restore probado 12/12) pero **nunca aplicado** (`step2_applied: false`, `freeze_activo: false`) | **Reservado para la ventana de DDL**, no para el cambio de build |
| `maintenance_window` | Página de mantenimiento o build de mantenimiento | **No existe** kill-switch de runtime; exigiría build + deploy | **No se usa**: crearía el downtime que este gate prohíbe crear |
| `staged_activation` | Cada operación se enciende al certificarse, no por fecha | **Ya es el mecanismo del producto**: `gatePorts` + `capabilities.json` (`catalogGate: CLOSED_AF2_OWNER_CAPTURE…`) | **Es la vía real** |

**Definición operativa (no decisión de owner):** el corte de identidad no necesita ventana de mantenimiento. Se compone de (1) aplicación de backend en una ventana de DDL con el full-freeze **ya autorizado** si hay altas concurrentes, y (2) cambio de build servido, que es atómico desde el punto de vista del usuario. Las altas creadas durante la ventana **no se borran** en un rollback: se conservan (el borrado es materia de `X-02`, no de operación).

**Regla de no invención:** no se propone ningún mecanismo nuevo de freeze ni de mantenimiento. «No crear downtime ni freeze real» se cumple usando los modos existentes.

---

## §6 `SESSION_PERSISTENCE`

**Hecho medido en código** (`v2-integration/approved/src/v2/auth/session-vault.ts`): sólo se persiste el **refresh token** y el `userId`, en `sessionStorage` (`chactivo.auth.session.v1`); el access token vive en memoria. El propio archivo declara el porqué: *«No usa `localStorage`: la línea base de privacidad medida es `ESSENTIAL_ONLY` (0 cookies, 0 entradas en `localStorage`) y esto la mantiene; `sessionStorage` ya se usa para el marcador del QA visual local y muere al cerrar la pestaña»*.

| Comportamiento | Resultado | Clase |
|---|---|---|
| `same_tab_restore` | Funciona: recargar en la misma pestaña conserva la caja; la restauración ocurre en el primer `auth.getState` (`autoConnect: false`) | `ACCEPTED_EXISTING_BEHAVIOR` |
| `cross_tab_behavior` | Una pestaña nueva **no** hereda `sessionStorage` ⇒ `signed_out` ⇒ hay que volver a entrar | `ACCEPTED_EXISTING_BEHAVIOR` — cambiar a `localStorage` rompería `D-PRIV-01` (`ESSENTIAL_ONLY`), que está **aprobado y aplicado**; ninguna pieza del contrato exige sesión compartida entre pestañas |
| `browser_restart_behavior` | Al cerrar la pestaña/ventana la caja desaparece ⇒ login de nuevo. Si el navegador «restaura pestañas», puede conservarla: comportamiento **del navegador**, no del producto | `UNKNOWN` declarado (no medido en este gate: es documentación, no ejecución de navegador) |

**Clasificación global: `ACCEPTED_EXISTING_BEHAVIOR`.** No es un gap técnico y no se pide aceptación nueva: la persistencia por pestaña es la **consecuencia directa** de una decisión de privacidad ya aprobada. `NO_CODE_CHANGE`.

**Salvedad honesta:** si el producto quisiera «seguir dentro» entre pestañas y reinicios, eso **sí** sería `PRODUCT_DECISION_REQUIRED` (implicaría almacenamiento persistente y revisar `ESSENTIAL_ONLY`). Hoy **ningún documento lo pide**, y por eso no se eleva.

---

## §7 `PRIVATE_CHAT_RLS`

```
PRIVATE_CHAT_RLS_HOTFIX_STATUS = AUTHORIZED_NOT_APPLIED
```

| Evidencia | Contenido |
|---|---|
| `CH01_B01_RLS_HOTFIX_EXECUTION_BLOCKED.md` | `CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL` · `AUTHORIZATION_RECORDED_AND_VALID` · `PACKET_READY_FOR_OWNER_EXECUTION` · `hotfix_sha256 75E4F669…` · `rollback_sha256 A8C76FD0…` · ventana ≤10 min · single transaction · delta esperado 1 función |
| `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json` | `RLS recursion P0 CONFIRMED`; `anon ⇒ 200 false` (comportamiento viejo) |
| `V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1.md` | sigue como bloqueante de Production |

**No se aplica nada en este gate** (`DO_NOT_APPLY_HOTFIX`, `sql_execution: FORBIDDEN`) y **no se cambia** la clasificación: sigue siendo gate independiente (paso `backend_execution` del candidato). Lo único que este gate registra es que la autorización existe y que lo que falta es **canal**, no permiso.

---

## §8 `NEXT_PREFLIGHT` — definido, no ejecutado

### §8.1 Qué debe medir

| Medición | Por qué | Hoy |
|---|---|---|
| `indexes` | El candidato declara 4 índices; los reales no se conocen (incluido el único parcial de `private_requests` vigente) | `UNKNOWN` |
| `foreign_keys` | `AMD-13` bloquea el borrado de cuenta por 2 FK; además hay que confirmar `profiles.id → auth.users` y los `on delete` | parcialmente conocido (migración), no medido en remoto |
| `rls_enabled` | 31 tablas; se desconoce cuántas tienen RLS activo | `UNKNOWN` |
| `policies` | Texto real de cada política; detectar el patrón recursivo | `UNKNOWN` |
| `grants` | ACL de tablas, funciones y **default ACL** de `public` (la trampa de `B4-G3`: las tablas nacen abiertas a los roles API) | `UNKNOWN` |
| `triggers` | `on_auth_user_created_profile` sobre `auth.users` y los `updated_at` de cada tabla | trigger confirmado en informe `B4` (2026-10-20), no medido hoy |
| `production_function_signatures` | 25 funciones; hay que separar firma de cuerpo (`identity_arguments` mete nombres de parámetro; `md5(prosrc)` es sólo el cuerpo) | `UNKNOWN` |
| `storage_policies` | `storage.objects` y `storage.buckets` (1 bucket hoy) | `UNKNOWN` |

### §8.2 Artefacto de sólo lectura — `OWNER_EXECUTION_NOT_AUTHORIZED_YET`

> **No ejecutado. No autorizado. No es parte de este gate.** Es SELECT puro sobre catálogos: no muta, no concede, no crea. Se pega a mano en el editor SQL de Production cuando el owner lo autorice. Si se autoriza, debe fijarse antes su SHA-256 y compararse después, como en `B01`/`A5.2`.

```sql
-- PREFLIGHT_READONLY_R1 · sólo lectura · project_ref uvggszuvxdrdbaaedqyr
-- Ejecutar como `postgres` (o rol con lectura de catálogos). Ninguna sentencia escribe.

-- 1. Índices
select schemaname, tablename, indexname, indexdef
from pg_indexes where schemaname = 'public' order by tablename, indexname;

-- 2. Claves foráneas y su acción
select c.conname, n.nspname as tabla_esquema, t.relname as tabla,
       a.attname as columna,
       rn.nspname as ref_esquema, rt.relname as ref_tabla, ra.attname as ref_columna,
       c.confdeltype as on_delete, c.confupdtype as on_update
from pg_constraint c
join pg_class t on t.oid = c.conrelid
join pg_namespace n on n.oid = t.relnamespace
join pg_class rt on rt.oid = c.confrelid
join pg_namespace rn on rn.oid = rt.relnamespace
join unnest(c.conkey)  with ordinality k(attnum, ord) on true
join unnest(c.confkey) with ordinality fk(attnum, ord) on fk.ord = k.ord
join pg_attribute a  on a.attrelid  = c.conrelid  and a.attnum  = k.attnum
join pg_attribute ra on ra.attrelid = c.confrelid and ra.attnum = fk.attnum
where c.contype = 'f' and (n.nspname in ('public','storage') or rn.nspname = 'auth')
order by tabla_esquema, tabla, c.conname;

-- 3. RLS activo por tabla
select n.nspname, c.relname, c.relrowsecurity, c.relforcerowsecurity
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where c.relkind = 'r' and n.nspname in ('public','storage')
order by n.nspname, c.relname;

-- 4. Políticas
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies where schemaname in ('public','storage')
order by schemaname, tablename, policyname;

-- 5. Grants de tablas y secuencias (ACL expandida)
select n.nspname as esquema, c.relname as objeto, c.relkind,
       coalesce(r.rolname,'PUBLIC') as rol, x.privilege_type,
       x.is_grantable
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) x
left join pg_roles r on r.oid = x.grantee
where n.nspname in ('public','storage') and c.relkind in ('r','p','S','v','m')
order by esquema, objeto, rol, x.privilege_type;

-- 6. Grants de funciones (con firma canónica y cuerpo aparte)
select n.nspname as esquema, p.proname,
       pg_get_function_identity_arguments(p.oid) as firma,
       p.prosecdef, p.proconfig, md5(p.prosrc) as cuerpo_md5,
       coalesce(r.rolname,'PUBLIC') as rol, x.privilege_type
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
left join pg_roles r on r.oid = x.grantee
where n.nspname in ('public','auth','storage')
order by esquema, p.proname, firma, rol;

-- 7. Default ACL del esquema `public` (la trampa: objetos nuevos nacen abiertos)
select n.nspname as esquema, d.defaclobjtype,
       coalesce(r.rolname,'PUBLIC') as rol, x.privilege_type
from pg_default_acl d
join pg_namespace n on n.oid = d.defaclnamespace
cross join lateral aclexplode(d.defaclacl) x
left join pg_roles r on r.oid = x.grantee
where n.nspname = 'public'
order by d.defaclobjtype, rol, x.privilege_type;

-- 8. Triggers
select n.nspname as esquema, t.relname as tabla, tr.tgname,
       pg_get_triggerdef(tr.oid) as definicion, tr.tgenabled
from pg_trigger tr
join pg_class t on t.oid = tr.tgrelid
join pg_namespace n on n.oid = t.relnamespace
where not tr.tgisinternal and n.nspname in ('public','storage','auth')
order by esquema, tabla, tr.tgname;

-- 9. Publicación realtime
select pubname, schemaname, tablename
from pg_publication_tables where schemaname = 'public'
order by pubname, tablename;

-- 10. Buckets (sólo metadatos: sin listar objetos ni contenido)
select id, name, public, file_size_limit, allowed_mime_types, created_at
from storage.buckets order by name;

-- 11. Extensiones relevantes
select extname, extversion from pg_extension order by extname;
```

**Por qué no se ejecuta aquí:** `sql_execution: FORBIDDEN`, y además no hay canal (`SUPABASE_ACCESS_TOKEN`/`PGPASSWORD` ausentes). Cualquier lectura en Production requiere autorización explícita del owner («toda lectura de datos requiere autorización explícita», `R8` del registro de decisiones críticas).

**Qué hace falta para autorizarlo:** frase con `project_ref`, SHA-256 del bloque anterior, ventana y rol ejecutor — mismo formato que `B01`. Hasta entonces: `OWNER_EXECUTION_NOT_AUTHORIZED_YET`.

---

## §9 Elementos de ingeniería detectados (no son preguntas al owner)

Se listan para que no se confundan con huecos de decisión. Ninguno cambia comportamiento visible ni política.

| # | Elemento | Clase | Nota |
|---|---|---|---|
| E-1 | Etiqueta `NEXT_GATE = V2_PRODUCTION_IDENTITY_MIGRATION_R1` en `R-13` | `STALE_LABEL` | Superada por el gate de diseño del candidato. Se corrige en el registro, no se reabre |
| E-2 | Contradicción de conteo de usuarios (1 vs 4) entre dos artefactos del 2026-10-20 | `DATA_CONFLICT` | Se resuelve en el preflight (§8), no con una decisión |
| E-3 | `user_already_exists` → `INVALID_INPUT` (errores que no revelan existencia) | `ENGINEERING_POSTURE` | Decisión de seguridad ya tomada en el mapa de errores; no cambia |
| E-4 | Persistencia por pestaña | `D-DERIVED` | Consecuencia de `D-PRIV-01` (`ESSENTIAL_ONLY`) |
| E-5 | `handle_new_user_profile()` depende de `username` que el cliente no envía | `ENGINEERING` (ya diseñado en el candidato, `A2`) | Sin efecto en la decisión del owner |
| E-6 | El registro es abierto porque el contrato no tiene campo de invitación | `CONTRACT_DERIVED` | Si alguien quisiera invitación, sería cambio de contrato: no está pedido |

---

## §10 OUTPUT

```
ORIGINAL_OWNER_DECISIONS_CLAIMED: 4        # O-01..O-04 del candidato
ACTUAL_OWNER_DECISIONS_REQUIRED:  1        # O-01, reducida a un sí/no
ALREADY_DECIDED:                  2        # O-02 · O-03
ENGINEERING_DECISIONS:            0        # ninguno de los cuatro; E-1..E-6 no suben al owner
OPERATIONAL_CUTOVER_DECISIONS:    1        # O-04
COUNSEL_DEPENDENT:                0        # de O-01..O-04; X-01..X-03 del candidato siguen aparte, sin cambio
UNKNOWN:                          0        # de O-01..O-04 (la composición 2+2 y el reinicio de navegador son UNKNOWN declarados, no decisiones)

PREEXISTING_SUPABASE_USERS_TOUCHED: 0
PRIVATE_CHAT_RLS_CHANGED:          NO     # AUTHORIZED_NOT_APPLIED, sin cambio
SQL_EXECUTED:                      0
QA_MUTATIONS:                      0
PRODUCTION_MUTATIONS:              0
APPROVED_TREE_CHANGED:             0
ENV_CHANGED:                       0
DEPLOY:                            NO
```

**Lo que el owner debe responder, entero y por escrito:** una sola frase sobre `O-01` (¿alguna de las 4 cuentas es tuya, y aceptas que queden intocables con error genérico en caso de colisión?). Nada más. `O-02`, `O-03` y `O-04` **no se preguntan**: están decididas o son de ingeniería/operación.

**Regla que queda vigente:** toda lectura real de Production (incluido el preflight de §8) requiere autorización explícita, con hash fijado, igual que `B01` y `A5.2`.

---

**verdict: success: V2_PRODUCTION_IDENTITY_OWNER_DECISIONS_RECONCILIATION_READY**
**stop: true**
