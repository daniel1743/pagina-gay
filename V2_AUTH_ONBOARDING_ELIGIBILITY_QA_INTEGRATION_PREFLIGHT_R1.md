# V2 · Auth / Onboarding / Elegibilidad — preflight de integración QA

**Archivo:** `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1.md`
**Gate:** `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1`
**Rol:** AGENTE 2 MORADO — BACKEND / RUNTIME / SECURITY / QA
**Modo:** `LOCAL / READ_ONLY / PREPARATION`
**Fecha:** 2026-10-29
**Base:** `V2_MODERATION_STAFF_QA_AMENDMENT_PACKAGE_R2_READY`

> **NO remote SQL. NO Production mutation. NO deploy.**
> Todo lo medido aquí se ejecutó en un clúster PostgreSQL 17.11 desechable
> (`elig-pg`, puerto 55435), destruido al terminar. Ninguna cifra de este
> documento es una certificación de QA.

---

## §0 · Resumen: dónde se rompe la cadena

La cadena que el objetivo pide unir es:

```
AUTH → SESSION → ONBOARDING → LEGAL ACCEPTANCE → ELIGIBILITY → SANCTIONS → PHOTO BEARER
```

Medido, de izquierda a derecha:

| Eslabón | Estado | Evidencia |
|---|---|---|
| AUTH | **no existe** en el cliente | `createUnavailablePorts()` devuelve `BACKEND_NOT_READY` a todo (`runtime.ts:97-107`) |
| SESSION | **no existe** | `auth.getState` → `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` |
| ONBOARDING | **GAP real** | la exigencia `photo` no se puede satisfacer: `photo.beginUpload/upload/activate` son `NOT_IMPLEMENTED_YET` |
| LEGAL ACCEPTANCE | **listo** | candidato validado **20/20** contra onboarding real |
| ELIGIBILITY | **listo tras el patch** | defecto medido y cerrado; **27/27** |
| SANCTIONS | **listo** | paquete `R2` certificado en local (91/91) |
| PHOTO BEARER | **preparado** | `setPhotoRuntimeAccessToken()` tiene **0 callers** |

Dos eslabones consecutivos, AUTH y SESSION, están vacíos por diseño; y
ONBOARDING no puede cerrarse ni con sesión, porque no hay forma de subir una
foto desde el cliente. El resto del backend está listo y probado.

**Consecuencia honesta:** la integración **no** está lista extremo a extremo.
Lo que este gate entrega es el backend y los cuatro diseños que faltaban, con
el hueco medido en vez de supuesto.

---

## §1 · Vencimiento de sanción y `is_eligible()`

### 1.1 · El defecto, reproducido

El paquete `R2` trae `moderation_expire_due_sanctions()`, pero sólo la invoca
`moderation_access_state()`. `is_eligible()` lee `profiles.access_restricted`
directamente. Medición pre-patch (clúster local, sanción de 10 días movida al
pasado **sin escritura** —ver §1.4):

```
F0  elegible antes de cualquier sanción            → true
F1  suspensión viva restringe                      → false   (correcto)
F1  DEFECTO · sanción vencida por reloj            → false   ← el defecto
F1  DEFECTO · proyección todavía true              → true
F1  DEFECTO · estado almacenado sigue active       → active
F1  DEFECTO · fuente todavía activa                → 1
```

Una persona cuya sanción terminó ayer sigue sin poder entrar, y el estado
almacenado dice que todo está en orden.

### 1.2 · Las tres opciones, comparadas

| | A · materializar al leer | **B · derivar** | C · cron |
|---|---|---|---|
| Una sola fuente de verdad | no: lectura y escritura discrepan | **sí: un predicado** | no: dos relojes |
| `is_eligible` puede seguir `STABLE` | **no** (forzaría `VOLATILE`) | **sí** | sí |
| Funciona en transacción de sólo lectura | **no** (`cannot execute UPDATE in a read-only transaction`) | **sí** (probado) | sí |
| Dependencia externa | ninguna | ninguna | `pg_cron` (no habilitado) |
| Hueco entre ejecuciones | ninguno | ninguno | hasta el siguiente tick |

**Recomendación: B**, con el predicado extraído a **una** función
(`moderation_effective_restriction(uuid)`) que usan tanto `is_eligible()` como
`moderation_refresh_access()`. Así la columna proyectada ya no puede contradecir
al predicado: es su caché.

La opción A se rechaza por un motivo duro: `is_eligible()` **debe** poder
ejecutarse en una transacción de sólo lectura. Un predicado de elegibilidad que
escribe no es un predicado, y cualquier verificador, réplica o export lo
rompería. Se probó: `begin transaction read only; select is_eligible(...)` pasa
con B y fallaría con A.

### 1.3 · Los tres bordes que se resolvieron (y por qué importan)

1. **Perfil sin procedencia de fuentes.** Si nadie registró una fuente para ese
   perfil, la restricción pudo venir de antes del paquete: manda la proyección.
   Si no, derivar desde cero **levantaría restricciones heredadas** — una
   escalada de privilegios silenciosa.
2. **Restricción previa + sanción revocada.** `moderation_access_prior` guarda
   el valor que había antes del primer toque. Si ya estaba restringido, quitar
   la sanción no lo rehabilita: lo que se levanta es la sanción, no lo que había
   antes. Probado (N7c/N7d).
3. **Perfil inexistente o uuid nulo.** Se lee **restringido** (fail-closed).
   Probado (N2/N3).

### 1.4 · Cómo se reprodujo el paso del tiempo (declarado)

No hay forma de avanzar `now()` dentro de la misma base. Para reproducir el
defecto se desactivó el trigger de sincronización mientras se movía
`starts_at`/`ends_at` al pasado, y se volvió a activar. El estado resultante es
**exactamente** el real del defecto: `state='active'`, ventana vencida, fuente
activa, proyección `true`. Insertar el estado final a mano habría esquivado lo
que se quería medir.

### 1.5 · Resultado

- Patch candidato: `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql`
  (`PRODUCTION_CANDIDATE · PREPARED_NOT_EXECUTED`).
- Prueba local: `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_LOCAL_TEST_R1.sql`
  · **27/27 PASS**.
- Regresión del paquete: `VERIFIER_R2` sobre la base con el patch aplicado sigue
  en **31 MATCH · 0 DIFFERENT · 1 INFO**.

---

## §2 · Override de entorno QA (resumen)

Diseño completo en `V2_RUNTIME_ENV_QA_OVERRIDE_DESIGN_R1.md`. Lo esencial:

- `EXPECTED_SUPABASE_URL` y `environment-manifest.json` fijan **Production**
  (`uvggszuvxdrdbaaedqyr`) y `validatePublicEnvironment` rechaza cualquier otro
  `ref`. Hoy el cliente **no puede** apuntar a QA.
- La propuesta es una allowlist explícita de `project-ref` con Production como
  valor por defecto y **fail-closed** ante cualquier valor no listado.
- El criterio de aceptación no es «funciona en QA» sino **«un build de
  Production no puede conectarse a QA ni por error de configuración»**.

---

## §3 · Sesión (resumen)

Plan completo en `V2_AUTH_SESSION_QA_EXECUTION_PLAN_R1.md`. Hallazgos medidos:

| Pregunta | Respuesta |
|---|---|
| Fuente del token | Supabase Auth; `Authorization: Bearer <access_token>` |
| Identidad en el servidor | PostgREST → `request.jwt.claim.sub` → `auth.uid()` |
| Duración | JWT corto (por defecto 3600 s); refresh rotatorio |
| `signOut` | revoca el refresh; el access sigue válido hasta `exp` |
| Multi-pestaña | cada pestaña tiene su propio módulo; no hay sincronía sin `storage` |
| `AUTH_REQUIRED` | `auth.uid()` nulo, no un 401 del proveedor |

**Certificable hoy: NO.** `runtime.ts` fija Production y no hay adaptador de
sesión. Ninguna prueba de extremo a extremo puede hacerse contra QA sin resolver
§2 y la implementación.

---

## §4 · Aceptación legal — validado contra onboarding real

`V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql` se aplicó sobre el stack **real**
(harness + `V2_P0_ART05_ONBOARDING_R1.sql`), con semilla previa que simula el
estado vivo de QA: **20/20 PASS**.

| Campo exigido | Dónde vive | Estado |
|---|---|---|
| `termsVersion` | `legal_documents.current_version` de `terms` | **NULL a propósito**: no hay texto aprobado |
| `privacyVersion` | idem de `privacy` | **NULL a propósito** |
| `normsVersion` | `legal_acceptances.norms_version` | sí |
| `ageRuleVersion` | `legal_acceptances.age_rule_version` | sí |
| `ageAttestation` | `age_attestation`, `CHECK (age_attestation)` | sí, sólo `true` |
| `accepted_at` | `accepted_at` | sí |
| `acceptance_source` | 3 valores cerrados | sí |
| `client_mutation_id` | `client_mutation_id`, ≥ 8 caracteres | sí |

**Historial, no último estado** (D-LEG-03 = A): `unique (user_id, document_type,
document_version)` y `superseded_at`. Probado (L14/L15): tras un cambio de
versión de normas hay **dos** filas, la antigua con `superseded_at` puesto y
**sigue existiendo**. `onboarding_policy_receipts` sigue siendo la proyección
que leen `onboarding_requirement_state()` e `is_eligible()` — no se cambió el
lector.

Lo que el candidato **rechaza** en vez de simular: aceptar `terms` o `privacy`
devuelve `DOCUMENT_VERSION_NOT_DECLARED`. Guardar una aceptación de un documento
que no existe sería peor que no tenerla.

---

## §5 · Puerta de onboarding — GAP medido

Secuencia canónica y estado real de cada paso:

| Paso | Fuente real | Estado |
|---|---|---|
| `AUTH_CONFIRMATION` | `onboarding_requirement_state.auth_confirmation` ← `auth.users.email_confirmed_at` | **existe** |
| `AGE_POLICY_AND_NORMS_ACCEPTANCE` | `onboarding_accept_policy_age(4 args)` + `legal_accept_document` | **existe** |
| `MANDATORY_PHOTO` | `onboarding_requirement_state.photo` ← `profile_photo_versions.state='ready'` | **existe el predicado, no el productor** |
| `ONBOARDING_COMPLETE` | `onboarding_complete(photo_version, client_mutation_id)` | **existe** |
| `/ahora` | ruta `_app/ahora.tsx` | **existe** |

El GAP está en el tercer paso y es de un tipo incómodo: **la exigencia existe y
el mecanismo para cumplirla no.**

`capabilities.json`, medido:

```
photo.beginUpload   NOT_IMPLEMENTED_YET   available:false
photo.upload        NOT_IMPLEMENTED_YET   available:false
photo.activate      NOT_IMPLEMENTED_YET   available:false
photo.getOperation  NOT_IMPLEMENTED_YET   available:false
photo.cancel        NOT_IMPLEMENTED_YET   available:false
```

Ninguna de las cinco puede crear una fila `ready` en `profile_photo_versions`.
Por tanto, **con sesión perfecta y backend perfecto, una cuenta nueva no puede
completar el onboarding**: `is_eligible()` siempre devolverá `false` y
`onboarding_get_state().stage` se quedará en `'photo'` para siempre.

No se inventa el paso que falta. Se registra: `ONBOARDING_GATE = GAP`, y la
condición de cierre es que exista **un** productor de `profile_photo_versions`
en estado `ready` (subida directa o procesamiento servidor), con su capacidad
declarada.

> Nota: `photo.readBlurred` y `photo.readOriginal` sí están `CERTIFIED_AVAILABLE`
> con `available:true`. Es correcto: certifican **lectura** del pipeline ya
> existente en QA, no la creación de versiones nuevas.

---

## §6 · Bearer de foto

### 6.1 · Estado medido

```
src/v2/photo-ports.ts:25   export function setPhotoRuntimeAccessToken(...)
→ 0 callers en todo el árbol
src/v2/runtime.tsx:22      attachPhotoRuntimePorts(createUnavailablePorts(),
                             { accessToken: photoRuntimeAccessToken })
```

La composición **ya está cableada**: el adaptador pide el token en cada llamada.
Lo que falta es que alguien lo escriba. Hoy `currentAccessToken` es `null` para
siempre y las dos operaciones `CERTIFIED_AVAILABLE` responden `AUTH_REQUIRED` en
el 100 % de los casos.

### 6.2 · La integración exacta

Un único punto de escritura, y sólo uno:

```ts
// dentro del futuro adaptador de auth.getState / signIn / signOut
setPhotoRuntimeAccessToken(session?.accessToken ?? null);
```

Reglas no negociables:

1. **Siempre desde la sesión.** El token sale de `AuthSession`; no hay parámetro,
   ni query, ni cabecera manual.
2. **`null` al cerrar sesión**, y también al cambiar de actor. `AppProvider` ya
   hace `bumpScope()` cuando cambia la identidad (`runtime.tsx:75-80`); el
   adaptador debe escribir `null` **antes** del bump.
3. **Nunca `localStorage`.** El proyecto mide `ESSENTIAL_ONLY` (0 cookies, 0
   `localStorage`); escribir el token ahí rompería esa medición y persistiría
   credenciales donde nadie las limpia.
4. **Nunca un fixture en la composición de Production.** El overlay de
   `LOCAL VISUAL QA` ya está doblemente cerrado (DEV + flag) y no debe tocar el
   bearer: si lo tocara, el mismo código serviría identidad ficticia con la
   bandera puesta.
5. **Un token caducado se refresca antes de reintentar**, no se pasa igual. Una
   petición con token vencido produce `AUTH_REQUIRED` indistinguible de «sin
   sesión».

`PHOTO_BEARER_INTEGRATION = READY`: el mecanismo es exacto, de una línea, y no
necesita decisiones nuevas. Su **ejecución** espera a `auth.getState` (§3).

---

## §7 · Tombstone de baja de cuenta

Paquete completo en `V2_ACCOUNT_DELETION_TOMBSTONE_DECISION_TECHNICAL_PACKET_R1.md`.
Dos diseños comparables, sin elegir por el owner:

- **A · hard-delete sin tombstone**: cumple el borrado de forma literal; el
  `CASCADE` desde `profiles` se lleva la evidencia de moderación.
- **B · tombstone mínimo pseudonimizado**: sustituye identidad por marcador y
  conserva las referencias 24 meses (`R-CLASS-MODERATION`), con riesgo de
  re-identificación medido.

La decisión es `D-ACCDEL-03`. **No se toma aquí.**

---

## §8 · Menor confirmado

`CONFIRMED_MINOR = DESIGNED_BY_D-LEG-05_B` · `IMPLEMENTED = NO` ·
`BLOCKED_BY_R-09_AND_AMD-13`. No se implementa ninguna RPC irreversible en este
preflight y no se invoca el rango. La autoridad ya no es una pregunta:
`owner` o `admin`, nunca quien abrió la revisión
(`V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`).

Lo que **sí** se mantiene y sigue funcionando (evidencia del paquete `R2`,
bloque D del test 91/91):

- `moderation_open_minor_review()` abre medida cautelar + revisión + alerta +
  auditoría en una transacción.
- `moderation_dismiss_minor()` exige **dos personas distintas** (CHECK en la
  tabla) y libera la cautelar.
- La medida cautelar **no** es una sanción: va en `account_holds`, no en
  `account_sanctions`, y no se apela.
- **0 funciones** que coincidan con `%confirm_minor%` (check C07 del verifier).

---

## §9 · Runbook de ejecución QA

En `V2_MODERATION_R2_QA_EXECUTION_RUNBOOK_R1.md`. Orden con criterio STOP tras
cada etapa: PRECHECK → SUBSTRATE → RPC → LEGAL → VERIFIER → BEHAVIOR →
ROLLBACK DRILL. **No se ejecuta en este gate.**

---

## §10 · Clasificación de artefactos

| Artefacto | Clase | Vigente |
|---|---|---|
| `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql` | `QA_ONLY` | sí |
| `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R2.sql` | `QA_ONLY` | sí |
| `V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R2.sql` | `READ_ONLY_VERIFIER` | sí |
| `V2_MODERATION_SUPERVISOR_STAFF_ROLLBACK_R2.sql` | `QA_ONLY` | sí |
| `V2_MODERATION_SUPERVISOR_STAFF_LOCAL_HARNESS_R2.sql` | `TEST_FIXTURE` · LOCAL_ONLY | sí |
| `V2_MODERATION_SUPERVISOR_STAFF_LOCAL_TEST_R2.sql` | `TEST_FIXTURE` | sí |
| `V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql` | `QA_ONLY` → `PRODUCTION_CANDIDATE` tras QA | sí |
| `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql` | **`PRODUCTION_CANDIDATE`** · no aplicado | **nuevo** |
| `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_LOCAL_TEST_R1.sql` | `TEST_FIXTURE` · LOCAL_ONLY | **nuevo** |
| `V2_P0_ART05_ONBOARDING_R1.sql` | `PRODUCTION_CANDIDATE` (paquete ajeno, sólo leído) | sí |
| `..._SUBSTRATE_R1` · `..._RPC_R1` · `..._VERIFIER_R1` · `..._ROLLBACK_R1` · `..._LOCAL_TEST_R1` | `SUPERSEDED` | no |
| Los 5 documentos de este gate | `HANDOFF` / `DESIGN_ONLY` | sí |

**Nada pasa a Production en este gate.** El patch candidato es el único artefacto
nuevo con destino Production, y su aplicación exige: certificación en QA,
decisión del owner sobre `D-ACCDEL-03` (no relacionada) y una ventana con
verificador antes/después.

---

## Salida

```
SANCTION_EXPIRATION_INTEGRATION       = READY
AUTH_ENV_QA_OVERRIDE_DESIGN           = READY
AUTH_SESSION_QA_CERTIFIABLE           = NO
PHOTO_BEARER_INTEGRATION              = READY
LEGAL_ACCEPTANCE_QA_CANDIDATE         = READY
ONBOARDING_GATE                       = GAP
ACCOUNT_DELETION_TOMBSTONE_OPTIONS    = READY
CONFIRMED_MINOR                       = DESIGNED_BY_D-LEG-05_B
MODERATION_R2_QA_RUNBOOK              = READY
REMOTE_SQL_EXECUTED                   = NO
PRODUCTION_CHANGED                    = NO
DEPLOY                                = NO
```

**VEREDICTO: `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_BLOCKED`**

Bloqueado por dos eslabones medidos y no por falta de trabajo: la sesión no
existe en el cliente (§3) y el paso obligatorio de foto no tiene productor (§5).
Todo lo demás está preparado, ejecutado en local y contado con cifras.
