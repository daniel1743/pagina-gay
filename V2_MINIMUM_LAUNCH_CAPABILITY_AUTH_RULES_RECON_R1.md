# V2_MINIMUM_LAUNCH_CAPABILITY_AUTH_RULES_RECON_R1

**Gate:** `V2_MINIMUM_LAUNCH_CAPABILITY_AUTH_RULES_RECON_R1`
**Modo:** `READ-ONLY AUDIT / MVP CAPABILITY RECON`
**Prioridad:** `P0_PREPRODUCTION`
**Fecha:** 2026-10-31
**Aplica:** `FROZEN_100`

**Mutaciones:** QA `NO` · Production `NO` · Firebase `NO` · frontend `NO` · contratos `NO` · capabilities `NO` · deploy `NO`.
**Archivos de código modificados:** 0. Este informe es el único artefacto creado.

---

## 0. Alcance y límite de lectura

La auditoría se hizo sobre el código y los artefactos físicos del repo, más el estado de QA
**declarado por este gate**:

```text
QA_STATE = FOUNDATION_APPLIED_WITH_FIXTURES_UNCLEANED
CAUSA_PROOFS = QA_SCHEMA_DRIFT + FIXTURE_ASSUMPTION
```

En esta sesión **no se pudo leer QA en vivo**: el runner no tiene canal SQL y las lecturas
remotas con credencial se bloquearon (ECONNRESET y política de materialización de
credenciales). Por tanto:

- Lo que el gate declara sobre QA se usa como **fuente de verdad** y se cita como `GATE_DECLARED`.
- Lo medido en recon anteriores se cita con su documento; no se presenta como medición de hoy.
- Todo lo no demostrado se marca `UNKNOWN` o `NOT_CERTIFIED`, nunca `PASS`.

**No se repite el error de ayer:** `foundation not applied` **no es** el estado actual. La
fundación está aplicada con fixtures sin limpiar (§9).

---

## 1. Inventario del manifiesto

Fuente: `v2-integration/approved/src/contracts/capabilities.json` (leído y contado hoy).

```text
CAPABILITIES_TOTAL = 102
CERTIFIED_AVAILABLE = 2
NOT_IMPLEMENTED_YET = 32
AVAILABLE_AFTER_BOUNDED_FIX = 53   (no es un estado "listo": available=false)
NOT_NEEDED_V2 = 15
OTHER = 0
BACKEND_NOT_READY (reasonCode) = 85
UNSUPPORTED (reasonCode) = 15
reasonCode null = 2
AVAILABLE_TRUE = 2
EVIDENCE_NON_NULL = 2
REMOTE_CERTIFICATION = false
contractVersion = 2.0.0-design.2
capabilitiesRevision = r7-design2-20261022.1
```

Aritmética: 2 + 32 + 53 + 15 = 102; 85 + 15 + 2 = 102.

**Corrección de cifra:** el gate y el master audit hablan de «107 capabilities». El manifiesto
medido tiene **102**. El «107» es una cifra heredada y no debe usarse para dimensionar el MVP.

Las dos certificadas son **sólo lecturas de foto**, y su evidencia es real contra QA:

| Operación | Evidencia |
|---|---|
| `photo.readBlurred` | `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1.md` §5 T1-T2, §9: 15/15 live en QA |
| `photo.readOriginal` | idem §5 T3-T13, §9: 15/15 live |

**Matiz decisivo:** esas dos lecturas necesitan el bearer de sesión. El bearer lo produce
`auth.getState` → `supabase-auth-session`. Como `auth.getState` está `NOT_IMPLEMENTED_YET` y
`gatePorts` bloquea **todas** las operaciones no certificadas (`src/v2/availability.ts:93-99`),
hoy **las dos capacidades certificadas no son alcanzables desde la app real**. Certificar auth
no es un trámite: es la puerta física de todo lo demás.

### Clasificación por dominio (sólo lo relevante al MVP)

`MUST` = candidato a `REQUIRED_FOR_SAFE_LAUNCH` · `DEFER` = puede esperar · `OUT` = `NOT_NEEDED_V2`.

| Dominio | Operaciones | Veredicto MVP |
|---|---|---|
| rules | `app.getRules`, `photo.getRules` | `MUST`; `app.getAvailability` `DEFER` (el manifiesto estático es la autoridad) |
| auth | `auth.getState`, `auth.signIn`, `auth.signUp`, `auth.signOut`, `auth.requestRecovery`, `auth.completeRecovery` | `MUST` los seis, con condición en recovery (§3) |
| onboarding | `onboarding.getState`, `onboarding.acceptPolicyAge`, `onboarding.complete` | `MUST` |
| profiles | `profile.getOwn`, `profile.get`, `profile.updateOwn` | `MUST` |
| people | `people.list` | `MUST` |
| ahora | `ahora.getSummary` | `DEFER` si se oculta/redirige; no es safety (§8) |
| opinLive + opinReplies | `opin.list`, `get`, `create`, `update`, `setState`, `remove`, `listComments`, `addComment`, `reply`, `removeComment`, `setLike`, `setReaction`, `setFavorite`, `listFavorites`, `shareIntent` (15) + `opin.historical` | `DEFER` si OPIN queda oculto (opción B, recomendada); `MUST` sólo si el owner declara OPIN en scope (opción A) |
| requests | `requests.list`, `send`, `respond`, `cancel` | `DEFER` a P0.5 |
| privateChat | `privateChat.list`, `open`, `getMessages`, `send`, `markDelivered`, `markRead` | `DEFER` a P0.5 |
| rooms | `rooms.list`, `rooms.listMessages`, `rooms.send` | `MUST` |
| presence | `presence.join`, `heartbeat`, `leave` | `DEFER` (salvo que «Disponibles ahora» sea promesa de lanzamiento) |
| notifications | `notifications.list`, `markRead`, `markAllRead` + `notificationPreferences.read/update` | `DEFER` (P1) |
| preferences | `preferences.get`, `updatePrivacy`, `updateTheme` | `DEFER` salvo que la UI muestre controles de privacidad (nunca mostrar un control muerto) |
| safety | `safety.block`, `unblock`, `listBlocked`, `report`, `listOwnReports` | `MUST` los cuatro primeros; `listOwnReports` `DEFER` |
| photo | `photo.getRules`, `beginUpload`, `upload`, `getOperation`, `activate`, `cancel` | `MUST` |
| photo (lecturas) | `photo.readBlurred`, `photo.readOriginal` | `MUST` — **ya certificadas** |
| photo (reveal) | `requestReveal`, `listRevealRequests`, `respondReveal`, `cancelReveal`, `revokeReveal` | `DEFER` si el lanzamiento muestra sólo blur; `MUST` si se promete revelado |
| push | `push.subscribe`, `unsubscribe`, `subscriptionStatus` | `DEFER` (NIY; VAPID server-only) |
| additional | `realtime.auth`, `realtime.room`, `realtime.conversation`, `realtime.notifications`, `realtime.opin`, `realtime.presence`, `realtime.requests`, `realtime.reveal` | `MUST` sólo `realtime.room`; el resto `DEFER` |
| excluded | 15 (`guest`, `firebaseRuntime`, `paidVerification`, `selfieDocument`, `forum`, `events`, `rewards`, `gaming`, `featuredAds`, `typing`, `deviceSessions`, `accountDeletion`, `personFavorites`, `personFollow`, `adminPrototype`) | `OUT` de V2 por contrato |

**Conteo MVP:** 30 capacidades `MUST` (2 ya certificadas). Todo lo demás es `DEFER` (57) o
`OUT` (15). Ninguna lista de 102 es un requisito de lanzamiento.

---

## 2. Matriz obligatoria

Leyenda: `FE` = contrato de cliente en `ports.ts` · `ADP` = adaptador cableado ·
`QA_SUB` = sustrato en QA · `QA_CERT` = comportamiento certificado en QA ·
`PROD_SUB`/`PROD_CERT` = igual en Production · `STATE` = clasificación del manifiesto.

**Brecha transversal `TR`:** el bundle V2 sólo habla **GoTrue** (`/auth/v1/*`) y
**`/api/photo/*`**. No existe transporte PostgREST/RPC en `src/` (grep `rest/v1|/rpc/` sólo
aparece en `src/server/photo/*` y sus tests). Por tanto, toda operación que no sea `auth.*` ni
lectura de foto necesita **un endpoint de servidor por dominio** (patrón foto) o un transporte
RPC nuevo. No es un adaptador: es infraestructura de cliente. `TR` se repite como bloqueador
real en cada fila afectada.

### 2.1 Rules

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | RLS | AUTH | STO | STATE | Bloqueador real | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `app.getRules` | rules | YES | todo `WithRules` depende de él; sin reglas las superficies protegidas no pintan | YES | NO | YES (función `app_get_rules()`, sólo `authenticated`) | NO | NO (recon §4: ausente) | NO | SÍ | SÍ | NO | `NOT_IMPLEMENTED_YET` | `TR` + certificación de actor | G1 |
| `photo.getRules` | rules | YES | límites MIME/bytes del pipeline de foto | YES | NO | YES (ART03 diseñado) | NO | NO | NO | NO | SÍ | NO | `NOT_IMPLEMENTED_YET` | `TR` + certificación | G2 |

### 2.2 Auth

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | RLS | AUTH | STO | STATE | Bloqueador real | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `auth.getState` | auth | YES | produce sesión **y bearer**; sin él nada es alcanzable | YES | YES | YES (GoTrue, 36 usuarios QA) | NO | SÍ (GoTrue, 4 usuarios) pero no montado | NO | NO | SÍ | NO | `NOT_IMPLEMENTED_YET` | falta certificación; **es la primera** | G1 |
| `auth.signIn` | auth | YES | login | YES | YES | YES | NO | NO (selector = Firebase) | NO | NO | SÍ | NO | idem | certificación QA + cutover | G1 / CUTOVER |
| `auth.signUp` | auth | YES | registro | YES | YES | YES (GoTrue, `mailer_autoconfirm:false`) | NO | NO | NO | NO | SÍ | NO | idem | **no existe trigger de perfil** (`profiles` nace vacío) | G0/G1 |
| `auth.signOut` | auth | YES | logout | YES | YES | YES | NO | NO | NO | NO | SÍ | NO | idem | certificación | G1 |
| `auth.requestRecovery` | auth | YES* | sin recuperación, un usuario bloqueado queda atrapado | NO (delegado a backend) | NO | NO (`callbackAllowlistConfigured:false`) | NO | NO | NO | NO | SÍ | NO | idem | allowlist `/auth/callback` + `/restablecer` | G1 |
| `auth.completeRecovery` | auth | YES* | idem | NO | NO | NO | NO | NO | NO | NO | SÍ | NO | idem | idem | G1 |

`*` Si el owner decide lanzar sin recuperación, debe existir una política explícita (no un
control muerto). Sin allowlist no hay enlace de correo válido.

### 2.3 Onboarding

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | RLS | AUTH | STO | STATE | Bloqueador real | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `onboarding.getState` | onboarding | YES | estado, requisitos y etapa; alimenta `EligibilityGate` | YES | NO | YES (ART05 + `onboarding_requirement_state`) | NO | NO | NO | SÍ | SÍ | NO | `NOT_IMPLEMENTED_YET` | `TR` + perfil previo | G1 |
| `onboarding.acceptPolicyAge` | onboarding | YES | edad 18+ y normas, versionadas | YES | NO | YES (recibos en `onboarding_policy_receipts`) | NO | NO | NO | SÍ | SÍ | NO | idem | `TR`; receipt por versión vigente | G2 |
| `onboarding.complete` | onboarding | YES | cierre con foto `ready` | YES | NO | YES (ART05) | NO | NO | NO | SÍ | SÍ | FOTO | idem | `TR` + foto activa | G2 |

### 2.4 Profile / Personas

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | RLS | AUTH | STO | STATE | Bloqueador real | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `profile.getOwn` | profiles | YES | perfil propio | YES | NO | YES (`profiles` + columnas ART05) | NO | PARCIAL (forma V1) | NO | SÍ | SÍ | NO | `NOT_IMPLEMENTED_YET` | `TR` | G3 |
| `profile.get` | profiles | YES | ver otra persona | YES | NO | YES/UNKNOWN (`person_card`, ART06) | NO | NO | NO | SÍ | SÍ | NO | idem | `TR` + RLS de visibilidad | G3 |
| `profile.updateOwn` | profiles | YES | nombre/bio/ciudad mínimos | YES | NO | YES | NO | PARCIAL | NO | SÍ | SÍ | FOTO | idem | `TR` + campos protegidos | G3 |
| `people.list` | people | YES | descubrimiento/Personas | YES | NO | YES/UNKNOWN | NO | NO | NO | SÍ | SÍ | NO | `NOT_IMPLEMENTED_YET` | `TR` + paginación/privacidad | G3 |

### 2.5 Photo

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | RLS | AUTH | STO | STATE | Bloqueador real | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `photo.beginUpload` | photo | YES | alta de foto | YES | NO | YES (5 buckets, 18 funciones) | NO | NO (1 bucket, 0 funciones) | NO | SÍ | SÍ | SÍ | `NOT_IMPLEMENTED_YET` | `TR` + adaptador de escritura | G2 |
| `photo.upload` | photo | YES | bytes | YES | NO | YES | NO | NO | NO | SÍ | SÍ | SÍ | idem | idem | G2 |
| `photo.getOperation` | photo | YES | polling de operación | YES | NO | YES | NO | NO | NO | SÍ | SÍ | SÍ | idem | idem | G2 |
| `photo.activate` | photo | YES | activa versión `ready` | YES | NO | YES | NO | NO | NO | SÍ | SÍ | SÍ | idem | idem | G2 |
| `photo.cancel` | photo | YES | cancelar | YES | NO | YES | NO | NO | NO | SÍ | SÍ | SÍ | idem | idem | G2 |
| `photo.readBlurred` | photo | YES | presentación de foto | YES | YES | YES | **YES** | NO | NO | SÍ | SÍ | SÍ | `CERTIFIED_AVAILABLE` | alcanzable sólo cuando auth esté certificado | G1→G2 |
| `photo.readOriginal` | photo | YES | propia foto / reveal autorizado | YES | YES | YES | **YES** | NO | NO | SÍ | SÍ | SÍ | `CERTIFIED_AVAILABLE` | idem | G1→G2 |
| reveal ×5 | photo | NO | sólo si se promete revelado | YES | NO | YES | NO | NO | NO | SÍ | SÍ | SÍ | `NOT_IMPLEMENTED_YET` | post-lanzamiento | G8 |

### 2.6 Chat Principal

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | RLS | AUTH | STO | STATE | Bloqueador real | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `rooms.list` | rooms | YES | sala Principal | YES | NO | **YES** (fundación aplicada; `principal` activa) | NO (PROOFS fallaron) | V1 (sin contrato V2) | NO | SÍ | SÍ | NO | `AVAILABLE_AFTER_BOUNDED_FIX` | `TR` + reparación de fixture + PROOFS | G5 |
| `rooms.listMessages` | rooms | YES | leer hilo | YES | NO | YES (`messages` + snapshot + reply + RLS) | NO | V1 | NO | SÍ | SÍ | NO | idem | idem | G5 |
| `rooms.send` | rooms | YES | enviar | YES | NO | YES | NO | V1 | NO | SÍ | SÍ | NO | idem | idem + `clientMutationId` | G5 |
| `realtime.room` | additional | YES | sin tiempo real el chat no es usable | — | NO | UNKNOWN (publicación no medida) | NO | UNKNOWN | NO | SÍ | SÍ | NO | `AVAILABLE_AFTER_BOUNDED_FIX` | `TR` + publicación/RLS | G5 |

### 2.7 Safety

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | RLS | AUTH | STO | STATE | Bloqueador real | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `safety.block` | safety | YES | nunca detrás de Premium | YES | NO | UNKNOWN (ART02; sin medición de hoy) | NO | V1 (sin `safety_*`) | NO | SÍ | SÍ | NO | `AVAILABLE_AFTER_BOUNDED_FIX` | `TR` + certificación con actores | G4 |
| `safety.unblock` | safety | YES | reversible | YES | NO | UNKNOWN | NO | V1 | NO | SÍ | SÍ | NO | idem | idem | G4 |
| `safety.listBlocked` | safety | YES | pantalla de bloqueados | YES | NO | UNKNOWN | NO | V1 | NO | SÍ | SÍ | NO | idem | idem | G4 |
| `safety.report` | safety | YES | reporte de persona/contenido | YES | NO | UNKNOWN | NO | V1 | NO | SÍ | SÍ | NO | idem | idem + `target_type` | G4 |
| `safety.listOwnReports` | safety | NO | confirmación basta | YES | NO | UNKNOWN | NO | V1 | NO | SÍ | SÍ | NO | idem | post-lanzamiento | G8 |

### 2.8 Operaciones diferidas (no MVP)

| Operación | Área | Launch | Why | FE | ADP | QA_SUB | QA_CERT | PROD_SUB | PROD_CERT | STATE | Bloqueador | Next gate |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `ahora.getSummary` | ahora | NO | no hay artefacto backend; puede ocultarse/redirigir | YES | NO | NO | NO | NO | NO | `NOT_IMPLEMENTED_YET` | no existe backend definido | G8 |
| `opin.*` (15) + `opin.historical` | OPIN | NO (B) | oculto; A sólo si entra en scope | YES | NO | YES (fundación) | NO | V1/parcial | NO | `AVAILABLE_AFTER_BOUNDED_FIX` / `NOT_IMPLEMENTED_YET` | PROOFS + import + ledger | G8 |
| `requests.*` (4) | requests | NO (P0.5) | privado no es necesario para Principal | YES | NO | UNKNOWN | NO | V1 (`42702` abierto) | NO | `AVAILABLE_AFTER_BOUNDED_FIX` | `TR` + estado | G7 |
| `privateChat.*` (6) | privateChat | NO (P0.5) | idem | YES | NO | UNKNOWN | NO | V1 (RLS recursiva) | NO | `AVAILABLE_AFTER_BOUNDED_FIX` | `TR` + RLS | G7 |
| `presence.*` (3) | presence | NO | «Disponibles ahora» no es safety | YES | NO | UNKNOWN (ART04) | NO | V1 | NO | `NOT_IMPLEMENTED_YET` | `TR` | G9 |
| `notifications.*` (5) | notifications | NO (P1) | ningún aviso es imprescindible (§13) | YES | NO | UNKNOWN | NO | V1 | NO | `AVAILABLE_AFTER_BOUNDED_FIX` | productores + `TR` | G9 |
| `preferences.*` (3) | preferences | NO* | sólo si la UI muestra controles | YES | NO | UNKNOWN | NO | V1 | NO | `AVAILABLE_AFTER_BOUNDED_FIX` | `TR` | G9 |
| `push.*` (3) | push | NO | NIY, VAPID server-only | YES | NO | NO | NO | NO | NO | `NOT_IMPLEMENTED_YET` | backend push inexistente | V2.1 |

`*` `preferences.updatePrivacy` pasa a `MUST` si Personas expone visibilidad/`hiddenFromDiscovery`.

---

## 3. Auth — estados y dónde están soportados

| Estado | Frontend | QA backend | Production backend | Nota |
|---|---|---|---|---|
| signup | SÍ (adaptador GoTrue; inalcanzable tras `gatePorts`) | SÍ (GoTrue vivo, confirmación exigida) | NO | falta bootstrap de `profiles` |
| login | SÍ | SÍ | NO | Production usa Firebase |
| session restore | SÍ (refresh token canjeado) | SÍ | NO | `auth.getState` sin certificar |
| logout | SÍ | SÍ | NO | idem |
| email confirmation | PARCIAL | PARCIAL | PARCIAL | `signUp` devuelve `confirmationRequired`; falta allowlist de callback |
| password recovery | NO | NO | NO | `callbackAllowlistConfigured:false`; adaptador delega en backend |
| session refresh | SÍ (una petición en vuelo) | SÍ | NO | rotación de refresh token |
| signed-out | SÍ (presentación) | SÍ | N/A | `EligibilityGate` redirige |
| anonymous denied | SÍ | SÍ | N/A | `guest` es `NOT_NEEDED_V2`; QA sin grants a `anon` |
| bootstrap | SÍ (presentación) | PARCIAL | NO | ART05 expone `stage`, no `sessionState` |
| eligible | SÍ | SÍ (`is_eligible`) | NO | autoridad única por `requirement_state` |
| read-only | SÍ (presentación) | **NO** | NO | `session_state/READ_ONLY` sólo existe en el candidato de avatar temporal, no desplegado |
| blocked | SÍ | PARCIAL (`access_restricted`) | NO | `session_state/BLOCKED` es candidato |

**Conclusión:** el frontend soporta los 13 estados como presentación; el backend QA soporta
login/sesión/refresh/logout/eligibility, **no** read-only ni recovery; Production no soporta
ninguno porque la autoridad es Firebase. `AUTH_QA_READY` para el MVP = **NO** sólo porque la
certificación no existe (y porque `gatePorts` bloquea `auth.getState` hasta certificarla).

---

## 4. Rules

```text
APP_GET_RULES_FRONTEND = PORT DECLARADO (`ports.ts:16`) + `WithRules` en Ahora, Personas,
                         Notificaciones, Ajustes, salas y superficies ocultas; adaptador NO;
                         fail-closed con BACKEND_NOT_READY
APP_GET_RULES_QA       = FUNCIÓN PRESENTE (`app_get_rules()`, sólo `authenticated`);
                         sin transporte de cliente; comportamiento NO certificado
APP_GET_RULES_PRODUCTION = AUSENTE (recon §4: `app_get_rules` ausente; landing usa
                         `product-truth`, no reglas)

CURRENT_POLICY_VERSION_SOURCE     = `platform_settings['community_policy'].value->>'version'`
                                    = `2026-10-28` (ART05; QA_DECLARED vivo; Production ausente)
CURRENT_AGE_RULE_VERSION_SOURCE   = `platform_settings['age_rule'].value->>'version'`
                                    = `18_PLUS_V1` (ART05; QA_DECLARED vivo; Production ausente)

RULES_FAIL_CLOSED = YES — `WithRules` pinta error, no datos; `gatePorts` devuelve
                    BACKEND_NOT_READY; `available:false` en el manifiesto
RULES_CAN_BLOCK_PRODUCT = YES — sin `app.getRules` ninguna superficie protegida pinta
                    contenido; es gate central, junto con auth/eligibility
```

El contrato también recibe `policyVersion`/`ageRuleVersion` como parámetros de
`onboarding.acceptPolicyAge`; el cliente no inventa versiones, las envía tal cual las da el
servidor. Las versiones vigentes son datos de `platform_settings`, no constantes del frontend.

---

## 5. Eligibility — modelo real vivo

El modelo **no** es «campos sueltos de `profiles`». La única proyección es
`onboarding_requirement_state(uid)`, y `is_eligible` deriva de ella. Requisitos exactos:

| REQUIREMENT | SOURCE_OF_TRUTH | SATISFIED_BY | QA_LIVE | PRODUCTION_LIVE | BLOCKER |
|---|---|---|---|---|---|
| auth confirmation | `auth.users.email_confirmed_at` | confirmación de correo de GoTrue | SÍ (GoTrue exige confirmación) | NO (Firebase autoridad; Supabase 4 usuarios sin montar) | cutover + allowlist |
| age | `onboarding_policy_receipts` + `current_age_rule_version()` | receipt con `age_attestation=true` y `age_rule_version='18_PLUS_V1'` | SÍ (tabla viva, `GATE_DECLARED`) | NO (tabla ausente) | aplicar ART05 + UI |
| policy | `onboarding_policy_receipts` + `current_policy_version()` | receipt con `policy_version='2026-10-28'` | SÍ (`GATE_DECLARED`) | NO | idem |
| photo | `profile_photo_versions.state='ready'` | activación de foto | SÍ (runtime de foto certificado en QA) | NO (0 funciones `photo_*`) | pipeline de escritura |
| onboarding complete | `onboarding_completions` + `is_eligible` | cierre con versión vigente y foto | SÍ (`GATE_DECLARED`) | NO | idem |
| profile basics | `profiles` (`is_guest=false`, `access_restricted=false`, `username/display_name ≥2`) | bootstrap de perfil | SÍ | PARCIAL (forma V1) | **falta trigger de creación de perfil** |

`is_eligible` = perfil no guest, no restringido, nombres válidos, **todos** los requisitos
satisfechos y cierre de onboarding con la política vigente.

**Hallazgo del fallo de PROOFS:** los fixtures asumían elegibilidad por campos de `profiles`;
la QA viva exige receipt de la política vigente y foto. Por eso falló
`QA_SCHEMA_DRIFT + FIXTURE_ASSUMPTION`. La reparación ya existe en local
(`FIXTURE_COMPATIBILITY_REPAIR_R1`, evidence 22-27 del paquete), pero **no forma parte del
one-paste que se ejecutó**. No se aplica ni se re-ejecuta en este gate.

---

## 6. Onboarding

| Operación mínima | Estado |
|---|---|
| get state | contrato SÍ; adaptador NO; función QA viva; comportamiento NO certificado |
| accept age/policy | contrato SÍ; función QA viva; adaptador y transporte NO |
| photo | lecturas certificadas; **escritura (begin/upload/activate/cancel) NO**; sin adaptador |
| complete | contrato SÍ; función QA viva; adaptador y transporte NO |
| read-only recovery | **frontend sí, backend no**: `READ_ONLY` sólo existe en el candidato de avatar temporal; ART05 no lo produce |
| expired temporary avatar | **candidato local, no desplegado**; `profile_temporary_avatars` 404 en QA; `set_temporary_avatar` sin puerto |

Política de privados con avatar temporal: `OWNER_DECISION_PENDING`. **No se decide aquí**; no se
elimina, no se extiende, no se convierte en política nueva.

**Requisito de arranque no cubierto por ninguna capability:** crear la fila `profiles` al
registrarse. Sin trigger/bootstrap, `is_eligible` nunca puede ser verdadero para una cuenta
nueva aunque confirme correo, acepte normas y suba foto.

---

## 7. Profile / Personas — mínimo

Mínimo de lanzamiento: `profile.getOwn`, `profile.get`, `profile.updateOwn` (nombre visible,
bio, ciudad), `people.list`, presentación de foto (`photo.readBlurred`, ya certificada) y
estado de privacidad (`profile_privacy`).

- Álbum avanzado, favorites y follow están `NOT_NEEDED_V2` o fuera de scope: **no son P0**.
- `profile.updateOwn` debe respetar los campos de sistema protegidos por
  `core_protect_onboarding_fields` (versión de política/edad de sólo lectura).
- Si Personas expone controles de visibilidad, `preferences.updatePrivacy` pasa a `MUST`.
- Production carece de `profile_privacy` y `person_card` (recon §4): no hay mínimo V2 allí.

---

## 8. Ahora

`ahora.getSummary` **no tiene artefacto backend** en el paquete canónico P0 (ART01–ART08 no
incluyen Ahora) y el manifiesto lo declara `NOT_IMPLEMENTED_YET`.

Evaluación de las tres salidas pedidas:

1. **Ahora mínimo**: requiere definir y certificar una operación backend nueva; no existe hoy.
2. **Ocultarlo temporalmente**: viable y **no bloquea la navegación**, pero hoy `eligible` aterriza
   en `/ahora` (`presentation-rules.ts`). Ocultarlo exige cambiar el destino de entrada (decisión
   de producto/frontend posterior, no de este gate).
3. **¿Bloquea la navegación?** No es un bloqueador de safety ni de capacidad: es un destino por
   defecto. Si se mantiene como landing sin backend, el primer pantallazo tras el login sería un
   error, lo que sí degrada el switch.

**Clasificación:** `REQUIRED_FOR_LAUNCH = NO` **si y sólo si** se oculta o se redirige a
Principal. Si el owner exige «Ahora básico», se convierte en `MUST` y necesita un gate de
backend propio (no está diseñado).

---

## 9. Chat Principal

Separación exigida:

```text
FOUNDATION_APPLIED = YES
  APPLY, sala `principal` activa, columnas legacy, snapshot de autor, reply, `opin_comments`,
  `import_ledger`, RLS de messages/opin, `qa_r1_room_state`, `qa_r1_policy_backup`.
  Fixtures persistidos: 2 usuarios `qa+r1-*@example.invalid`, 20 mensajes, 10 posts,
  2 comentarios, 32 filas de ledger, 1 receipt de política. La limpieza NO corrió porque
  PROOFS falló.

CERTIFIED_AFTER_FIXTURE_REPAIR = NO — pendiente
  1. re-entregar el one-paste con la reparación de compatibilidad (receipt vigente + foto);
  2. re-ejecutar PROOFS (19) y VERIFIER final (38) en QA;
  3. ejecutar FIXTURE CLEANUP y POST-CLEANUP VERIFIER;
  4. certificar con **dos actores autenticados reales**: listar Principal, leer, enviar,
     responder, reconectar, snapshot de autor y lectura histórica.
```

Operaciones mínimas: `rooms.list`, `rooms.listMessages`, `rooms.send`, `realtime.room`.
`presence.*` no es necesario para enviar/leer; sólo para «Disponibles ahora».

**Bloqueador real adicional:** aunque la fundación esté aplicada, el cliente **no tiene
transporte** para salas/mensajes (`TR`). La certificación de backend y la de cliente son dos
gates distintos.

---

## 10. OPIN — A/B

**A. Necesario en lanzamiento.** Sólo si el owner declara OPIN dentro del scope público. En ese
caso: `opin.list/get/create/listComments/addComment/reply` + reacciones elegidas + provenance +
expiración + `import_ledger` + decisión sobre histórico. Requiere cerrar PROOFS/VERIFIER,
importar sólo el corpus aprobado (256 posts/427 comentarios, 28 PII redactada, 43 quarantined)
con dry-run/verifier, y certificar con actores.

**B. Puede ocultarse y entrar después (recomendada).** La UI V2 de OPIN ya es `HiddenSurface`
(«OPIN todavía no está abierto»), no hay formulario de publicación/comentario montado y el
histórico no está importado. Mantenerlo oculto **no bloquea el switch** y evita prometer
contenido sin autor histórico ni PII resuelta.

**No se decide por el usuario:** la elección A/B es del owner (§15). Lo que sí es técnico:
OPIN **no** es P0 por existir en el producto; sólo lo es si A.

---

## 11. Safety mínimo

Capacidades mínimas: `safety.block`, `safety.unblock`, `safety.listBlocked`, `safety.report`
(persona y, si hay contenido visible, contenido). `safety.listOwnReports` es opcional.

- **Nunca detrás de Premium:** el grupo `safety` no depende de `paidVerification`
  (`NOT_NEEDED_V2`); no hay acoplamiento en el manifiesto ni en el contrato.
- Enforcement servidor: `safety_blocked_between` debe aplicarse en salas (y en privados si se
  activan); ocultar el botón no es autorización.
- QA: ART02 define las funciones; **no se midió su comportamiento hoy**. Production: sólo
  `blocks`/`reports` V1, sin `safety_*`.
- `safety.report` necesita `target_type` y una sanción con efecto; el defecto `AMD-13` sigue
  abierto (legal/moderación) pero **no impide** registrar un reporte en el mínimo.

**Clasificación:** `MUST_HAVE`. Es el único grupo, junto con auth/onboarding, que no admite
«V2.1» sin degradar confianza y seguridad.

---

## 12. Private chat / Requests — P0 / P0.5 / P1

| Pregunta | Respuesta razonada |
|---|---|
| ¿Principal puede lanzar sin privado? | **Sí.** `rooms.*` no depende de `requests.*` ni de `privateChat.*` |
| ¿OPIN requiere privado? | **No.** OPIN es contenido público; el contacto privado es opcional |
| Impacto UX | Se pierde el 1:1; el perfil no debe mostrar «Solicitar chat» si no existe backend (control muerto) |
| Impacto safety | Menor superficie de acoso; block/report siguen siendo obligatorios |

**Clasificación:** `requests.*` + `privateChat.*` = **P0.5** (inmediatamente después del switch,
antes de exponer el CTA privado). Si el owner exige privado en el lanzamiento, pasan a **P0** y
añaden 10 operaciones + `realtime.conversation` + avisos de solicitud + RLS de conversación.
**P1** no: el producto es de conversación y el privado es parte de su promesa; aplazarlo a V2.1
sería ocultar una función central. La política de privados con avatar temporal sigue
`OWNER_DECISION_PENDING` y refuerza el P0.5.

---

## 13. Notifications

Ninguna capability de notificaciones es imprescindible para el primer switch:

- confirmación de correo = correo transaccional de GoTrue, no `notifications.*`;
- safety = el reporte responde con recibo en la propia acción; no requiere feed;
- critical system state = sesión/eligibility/gate, no una notificación;
- solicitudes = diferidas con privados (P0.5).

`notifications.list/markRead/markAllRead` = **P1**; `notificationPreferences.*` = **P1**;
`push.*` = **V2.1** (NIY, sin backend ni VAPID). No se marca P0 por tener UI.

---

## 14. Production authority

```text
V2_AUTHORITY_QA = Supabase QA `lbabocnkvdxjuddbaarn`
  - GoTrue vivo (36 usuarios), ART05 vivo (eligibility por receipts + requirement_state),
    fundación Chat/OPIN aplicada con fixtures sin limpiar.
  - El cliente V2 sólo puede hablar GoTrue y /api/photo/*: la mayoría de operaciones
    NO es ejercitable todavía por falta de transporte.

V2_AUTHORITY_PRODUCTION = FIREBASE
  - `VITE_AUTH_PROVIDER` ausente en repo/.env/Vercel → el selector resuelve Firebase.
  - Supabase Production `uvggszuvxdrdbaaedqyr`: 4 usuarios Auth, esquema legacy/parcial,
    31 tablas / 25 RPC / 1 bucket, 0 funciones `photo_*`, sin `app_get_rules`,
    sin `is_eligible`/`onboarding_*`, sin `profile_privacy`/`person_card`.

FIREBASE_RUNTIME_DEPENDENCY_REMAINING = V1 (raíz `src/`) únicamente.
  - El bundle V2 (`v2-integration/approved/src`) tiene 0 imports de Firebase/Firestore
    (grep: sólo tests y manifests).
  - Datos que siguen en Firebase: identidad legacy, documentos de usuario/premium,
    contenido histórico OPIN/Principal. No son dependencia de runtime del bundle V2.

SUPABASE_RUNTIME_DEPENDENCY = GoTrue (auth), runtime de foto en servidor (`service_role`,
/api/photo/*), y —pendiente— transporte de datos para el resto de dominios.

CUTOVER_GAP = 18 ítems del recon de identidad (§4), núcleo:
  proveedor declarado; allowlist /auth/callback y /restablecer; sustrato V2 (tablas/funciones/
  buckets) en Production; bootstrap de perfil; deploy target V2; mapping/fallback de cuentas.
```

---

## 15. MVP capability set

### MUST_HAVE_BEFORE_PUBLIC_SWITCH (30)

```text
app.getRules, photo.getRules
auth.getState, auth.signIn, auth.signUp, auth.signOut,
auth.requestRecovery, auth.completeRecovery
onboarding.getState, onboarding.acceptPolicyAge, onboarding.complete
profile.getOwn, profile.get, profile.updateOwn
people.list
photo.beginUpload, photo.upload, photo.getOperation, photo.activate, photo.cancel,
photo.readBlurred*, photo.readOriginal*
rooms.list, rooms.listMessages, rooms.send, realtime.room
safety.block, safety.unblock, safety.listBlocked, safety.report
```
`*` ya `CERTIFIED_AVAILABLE`; las otras 28 no. Además: **triggers/bootstrap de perfil** y
**transporte de datos** son precondiciones no-capability de estas 30.

### SAFE_TO_DEFER_V2_1 (57)

- `opin.*` 15 + `opin.historical` (si opción B)
- `requests.*` 4 + `privateChat.*` 6 + `realtime.conversation/requests`
- `presence.*` 3 + `realtime.presence`
- `notifications.*` 5 + `notificationPreferences.*` 2 + `push.*` 3
- `preferences.*` 3 (salvo `updatePrivacy` si la UI lo expone)
- reveal ×5 + `realtime.reveal`
- `ahora.getSummary` (si se oculta/redirige)
- `app.getAvailability`, `safety.listOwnReports`, `realtime.auth/notifications/opin`
- avatar temporal (no está en el manifiesto; `OWNER_DECISION_PENDING`)

### REJECT_AS_LAUNCH_BLOCKER

1. «Hay 107 capabilities y hay que implementarlas» — son **102**, y el MVP necesita **30**.
2. «Chat/OPIN foundation no está aplicada» — **falso hoy**: aplicada con fixtures sin limpiar.
3. Import histórico OPIN / 43 quarantined / PII — sólo si OPIN = A.
4. Principal500 / cuota Firestore — sólo si el lanzamiento promete histórico.
5. Migración transparente de ~1.518 registrados — el re-registro documentado es fallback válido.
6. Feed de notificaciones, preferencias y push.
7. Álbum, favorites, follow, Esencias standalone, events, forum, rewards, gaming, ads,
   typing, device sessions, admin prototype (`NOT_NEEDED_V2` o propuestas).
8. `ahora.getSummary` si Ahora se oculta/redirige.
9. Todos los streams realtime (basta `realtime.room`).
10. Inventario de contaminación CRIPQER como capability (es higiene pre-cutover, no función).

---

## 16. Orden de certificación

Cada gate agrupa un dominio seguro; no se abre un gate por operación.

```text
CAPABILITY_GATE_00 — Release provenance + perfil bootstrap + transporte
  - árbol V2 rastreado/hasheado; decisión de transporte de datos (endpoint por dominio o RPC);
  - trigger/servicio que crea `profiles` al registrarse.
  (no es una capability; sin esto G1/G2 no se pueden ejercer)

CAPABILITY_GATE_01 — Auth + Rules + Eligibility (primero, porque gatea todo)
  auth.getState (prioridad absoluta: produce el bearer), signIn, signUp, signOut,
  app.getRules, onboarding.getState.
  Evidencia: sesión QA real, cada transición signed_out/bootstrap/eligible/blocked,
  reload sin fixture, y que photo.readBlurred siga respondiendo con el bearer.

CAPABILITY_GATE_02 — Onboarding + Photo escritura
  acceptPolicyAge, complete, photo.getRules/beginUpload/upload/getOperation/activate/cancel.
  Incluye recovery (signUp/confirmación/recuperación + allowlist) si el owner lo exige.

CAPABILITY_GATE_03 — Profile/Personas mínimo
  profile.getOwn/get/updateOwn, people.list, photo.readBlurred en superficie, privacidad.

CAPABILITY_GATE_04 — Safety mínimo
  block/unblock/listBlocked/report + enforcement en salas (y privados si se activan).

CAPABILITY_GATE_05 — Chat Principal
  Reparar fixtures → PROOFS 19 + VERIFIER 38 → cleanup → dos actores:
  rooms.list/listMessages/send, reply, reconexión, snapshot, histórico.

CAPABILITY_GATE_06 — Avatar temporal (sólo si el owner lo activa)
  desplegar candidato QA, añadir puerto/adaptador/entrada de manifiesto, certificar 1..50
  y reloj servidor. Si no se activa: ocultar elección y exigir foto real.

CAPABILITY_GATE_07 — Private/Requests (P0.5, después del switch o antes si el owner lo exige)
  requests.*, privateChat.*, realtime.conversation, avisos de solicitud.

CAPABILITY_GATE_08 — OPIN (sólo opción A) y superficies diferidas
  opin.* + historical + import ledger; reveal/reveal lifecycle; listOwnReports.

CAPABILITY_GATE_09 — Notificaciones/Presence/Ahora (P1)
  notifications.*, presence.*, ahora mínimo si el owner lo exige.
```

Regla de secuencia: **ningún gate se abre si el anterior no tiene evidencia de actor real**; la
certificación de servidor no sustituye la de cliente (`portfolio`/`gatePorts`) ni al revés.

---

## Salida final

```text
GATE =
V2_MINIMUM_LAUNCH_CAPABILITY_AUTH_RULES_RECON_R1

CAPABILITIES_TOTAL = 102
MVP_REQUIRED_CAPABILITIES = 30 (2 ya certificadas; 28 pendientes)
DEFERRED_CAPABILITIES = 57 (+15 NOT_NEEDED_V2 fuera de V2)

AUTH_QA_READY = NO — adaptador GoTrue vivo, pero sin certificación y bloqueado por gatePorts
AUTH_PRODUCTION_READY = NO — Firebase es la autoridad; Supabase Auth no montada

RULES_QA_READY = NO — `app_get_rules()` presente (authenticated), sin transporte ni certificación
RULES_PRODUCTION_READY = NO — función ausente

ELIGIBILITY_QA_READY = NO — modelo vivo (requirement_state + receipts) presente; sin certificación
ELIGIBILITY_PRODUCTION_READY = NO — tablas/funciones ausentes

ONBOARDING_QA_READY = NO — funciones vivas; adaptador/transporte y escritura de foto pendientes
ONBOARDING_PRODUCTION_READY = NO

PROFILE_MINIMUM_READY = NO
AHORA_MINIMUM_READY = NO (no bloquea si se oculta/redirige)
CHAT_PRINCIPAL_MINIMUM_READY = NO — FOUNDATION_APPLIED; CERTIFIED_AFTER_FIXTURE_REPAIR pendiente
OPIN_MINIMUM_READY = NO (recomendado mantener oculto: opción B)
SAFETY_MINIMUM_READY = NO

REAL_P0_BLOCKERS =
1. AUTH/SESIÓN sin certificar: `auth.getState` gatea todo y sin bearer las 2 capacidades
   certificadas son inalcanzables; falta bootstrap de `profiles` al registrarse.
2. TRANSPORTE DE DATOS inexistente en el cliente V2 (sólo GoTrue + /api/photo/*): toda
   capability no-foto necesita endpoint de servidor o RPC; sin él ningún adaptador es ejercitable.
3. RULES + ELIGIBILITY + ONBOARDING sin certificación end-to-end; Chat Principal con
   FOUNDATION_APPLIED pero PROOFS fallidos por fixture y fixtures sin limpiar; Safety sin
   comportamiento medido. (Release provenance/Vercel se registran fuera de este gate, §0.)

FALSE_OR_STALE_BLOCKERS_REMOVED =
- "foundation not applied" (estado actual: APPLIED_WITH_FIXTURES_UNCLEANED)
- "107 capabilities" (son 102) y "hay que implementar todas" (MVP = 30)
- OPIN histórico / Principal500 / migración de registrados como blockers universales
  (sólo si el owner promete histórico o OPIN = A)
- notificaciones, push, presence, álbum, favorites, Esencias como P0
- todos los streams realtime (basta realtime.room)
- ahora.getSummary como blocker de navegación (si se oculta/redirige)

SAFE_TO_DEFER_V2_1 =
OPIN (si B), requests/privateChat (P0.5), presence, notifications/preferences/push,
preferences, reveal lifecycle, Ahora, avatar temporal (decisión owner), app.getAvailability,
safety.listOwnReports, streams no-room.

OWNER_DECISIONS_REQUIRED =
1. OPIN: A (en launch) o B (oculto, entra después).
2. Avatar temporal: activar (desplegar backend + puerto) u ocultar y exigir foto real.
3. Política de privados con avatar temporal: OWNER_DECISION_PENDING (no se toca).
4. Recuperación de contraseña: allowlist + política, o lanzamiento sin recuperación declarado.
5. Ahora: mínimo backend nuevo, u ocultar/redirigir el destino de entrada.
6. Privado/solicitudes: P0 en launch o P0.5 inmediatamente después.
7. Histórico (Principal500/OPIN) y migración de registrados: incluidos o re-registro declarado.
8. Reveal de foto: blurred-only en launch o ciclo completo.
9. Copy legal/edad/retención final (counsel) y destino de release/Vercel.

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
FIREBASE_CHANGED = NO
CAPABILITIES_CHANGED = NO
DEPLOY = NO

FINAL_VERDICT =
V2_MINIMUM_LAUNCH_CAPABILITY_AUTH_RULES_RECON_R1_READY_FOR_EXECUTION_GATES
```

**Alcance del veredicto:** el recon está completo y deja un conjunto MVP ejecutable y ordenado.
No significa que QA o Production estén listos: todos los flags de readiness son `NO`. La primera
gate de ejecución es `G0` (provenance + perfil + transporte) y `G1` (auth/rules/eligibility);
ninguna se ha iniciado. Las lecturas vivas de QA no se pudieron ejecutar en esta sesión (§0).

**STOP.**
