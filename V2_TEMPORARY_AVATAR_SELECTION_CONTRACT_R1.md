# V2_TEMPORARY_AVATAR_SELECTION_CONTRACT_R1

**Gate:** `V2_TEMPORARY_AVATAR_SELECTION_CONTRACT_R1`
**Base:** `V2_TEMPORARY_AVATAR_24H_FRONTEND_INTEGRATION_R1` (`ACCEPTED_PARTIAL / CONTRACT_BLOCKED`)
**Aplica:** `FROZEN_100` — sin rediseño del sistema de avatar temporal.
**Fecha:** 2026-10-31
**Cambios de código en este gate:** ninguno. Ver §3.
**QA / Producción / Firebase / deploy:** no tocados.

---

## 1. Precheck

```text
PHYSICAL_REPO_PATH = C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat
ACTIVE_BRANCH = integrar-cambios
GIT_HEAD = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
GIT_DIRTY = YES (1036 entradas sin stage; `v2-integration/approved/` no está versionado en este repo)
CANONICAL_FRONTEND = v2-integration/approved
BACKEND_OPERATION_FOUND = YES — sólo como artefacto candidato QA + harness local
BACKEND_OPERATION_NAME = public.set_temporary_avatar(p_variant smallint)
PORT_ALREADY_EXISTS = NO
CAPABILITY_ALREADY_EXISTS = NO
```

---

## 2. Auditoría de la operación existente

Fuente única: `V2_TEMPORARY_AVATAR_24H_QA_CANDIDATE_R1.sql` líneas 418–451 y 559–571
(candidato **no aplicado** a QA ni a Producción; así lo declara su cabecera y así lo
registró la gate de fundación: `profile_temporary_avatars` → 404 en QA).

| Punto auditado | Hallazgo |
|---|---|
| **Inputs** | `p_variant smallint` único y obligatorio. Sin `now`, sin `started_at`, sin `user_id` (sale de `auth.uid()`) |
| **Output** | `public.temporary_avatar_vm(uid)` → JSONB con `photoRequirementState`, `label`, `variant`, `startedAt`, `expiresAt`, `remainingSeconds`, `canParticipatePublic`, `canInitiatePrivate` |
| **Validación** | `p_variant is null or < 1 or > 50` → `raise exception 'INVALID_INPUT: variant'` |
| **Rango** | `1..50` (coherente con `check (variant between 1 and 50)` de la tabla) |
| **Autoridad del reloj** | `temporary_avatar_now()` (= `now()` en producción; reloj controlado en el harness). El cliente no aporta tiempo |
| **Comienzo de las 24 h** | **No lo escribe esta función.** Lo escribe `v2_touch_first_access_internal` (primer acceso real a V2, invocado por `onboarding_get_state`). La selección sólo escribe `selected_at` |
| **Idempotencia** | `insert … on conflict (profile_id) do update set variant, selected_at`. Repetir la misma variante deja el mismo `variant`; el reloj no se mueve |
| **Elegibilidad** | La selección **no** exige `is_eligible`: es cosmética. Sí exige sesión, perfil y ausencia de foto real |
| **Errores** | `AUTH_REQUIRED` (sin sesión) · `INVALID_INPUT: variant` · `PROFILE_NOT_FOUND` · `REAL_PHOTO_PRESENT` (ya tiene foto real) |
| **RLS / autorización** | `security definer`, `search_path` fijado; tabla con RLS y **cero políticas de cliente**; `revoke all` de `public, anon`; `grant execute` a `authenticated, service_role` |
| **Ya existe avatar temporal** | Actualiza `variant` + `selected_at`; `started_at`/`expires_at` intactos (trigger `enforce_temporary_avatar_window` los hace inmutables) |
| **Existe REAL_PHOTO** | `REAL_PHOTO_PRESENT`; no se crea ni se modifica fila |
| **Cuando ha expirado** | Permite cambiar la variante (cosmético). **No** restaura participación: `photo_requirement_state` sigue `TEMPORARY_AVATAR_EXPIRED` y `is_eligible` sigue falso |
| **Antes del primer acceso** | Crea la fila con `started_at = null` → estado `TEMPORARY_AVATAR_AVAILABLE`; el primer acceso conserva la variante elegida y arranca el reloj (T15 local) |

**Evidencia local ya existente** (`V2_TEMPORARY_AVATAR_24H_LOCAL_TESTS_R1.sql`, PG 17.11):
`T13` acepta 1 y 50, rechaza 0 y 51 con `INVALID_INPUT`; `T15` conserva la elección al
primer acceso; `T16` no arranca el reloj en el alta ni en la migración; `T12` demuestra
`started_at` inmutable.

**Observaciones (no se cambian):**

- `SC-03` La selección no comprueba `is_guest`/`access_restricted`. Es inocuo: la variante
  no concede participación; `is_eligible` sigue decidiendo.
- `SC-04` Un expirado puede cambiar la variante; no recupera participación.
- `SC-05` Postgres redondea un JSON no entero al castear a `smallint`; el cliente propuesto
  valida enteros, pero la autoridad final es el servidor.

---

## 3. Por qué no se añadió el puente

El gate condiciona §2: *«Si la operación backend está realmente disponible y
certificable: añadir…»*. La auditoría dice que **hoy no lo está**:

| # | Precondición incumplida | Evidencia |
|---|---|---|
| 1 | La función no existe en ningún entorno vivo | Sólo aparece en `V2_TEMPORARY_AVATAR_24H_QA_CANDIDATE_R1.sql`, harness local y verificador. `supabase/migrations/` no tiene ninguna migración de avatar temporal. La fundación registró la tabla ausente en QA (404) y QA sin canal SQL/DDL |
| 2 | Sin destino vivo no hay certificación posible | `capabilities.json` exige `CERTIFIED_AVAILABLE` + `evidence` no nulo (`src/v2/availability.ts`). Marcar `available: true` sería una certificación falsa y la llamada fallaría en runtime con `PGRST202` (función inexistente) |
| 3 | No hay transporte de cliente | El bundle sólo habla GoTrue por `fetch` (`supabase-auth-session.ts`) y `/api/photo/*`; no existe transporte PostgREST/RPC en `src/v2`. Añadirlo es una vertical nueva, no un puente |

Añadir `ports.ts` + una entrada `NOT_IMPLEMENTED_YET` sería declarativo e inejercitable:
no persiste nada, no se puede probar contra backend y crea superficie de contrato sin
aprobación de engineering (AGENTS reserva la semántica de contratos). Por eso **no se
añadió nada**; el parche exacto queda en el anexo §7, listo para aplicar cuando existan
las tres precondiciones.

---

## 4. Política de privados (`OWNER_DECISION_PENDING`)

```text
TEMP_AVATAR_PUBLIC_PARTICIPATION = ALLOWED_WHILE_ACTIVE (0–24 h) — BACKEND_RULE: is_eligible
TEMP_AVATAR_PRIVATE_INITIATION = BLOCKED_WITHOUT_REAL_PHOTO — BACKEND_RULE (candidato) + FRONTEND_CONSERVATIVE_GUARD
PRIVATE_POLICY_SOURCE = BACKEND_RULE (set_temporary_avatar no interviene; can_initiate_private = is_eligible AND has_ready_photo; trigger private_requests_real_photo_guard) + FRONTEND_CONSERVATIVE_GUARD (oculta «Solicitar chat»/«Abrir chat» y apaga composers) — OWNER_DECISION_PENDING
```

- **BACKEND_RULE (candidato, no aplicado):** `can_initiate_private(uid) = is_eligible(uid)
  and has_ready_photo(uid)`; trigger `before insert` en `private_requests` →
  `REAL_PHOTO_REQUIRED: private contact`. Cubre todos los caminos de inserción.
- **FRONTEND_CONSERVATIVE_GUARD (aprobado, sin cambios en este gate):** `participationOf`
  marca `privateBlocked` para cualquier estado temporal distinto de `REAL_PHOTO`, oculta
  la acción y muestra el copy de foto real. Es defensa en profundidad, no autorización.
- **No se tocó ni se extendió** ninguna de las dos. La decisión del owner sigue pendiente.

---

## 5. `LEGACY_UNOWNED`

Sin cambios: se sigue derivando de la ausencia de perfil (`content_author_photo_state(null)`),
sin cuenta Supabase, sin fila en el ledger, sin temporizador, sin navegación a perfil real y
sin participación. La prueba local `T14` lo verifica; los 18 tests de frontend de la gate
anterior (incluido `LEGACY_UNOWNED never shows a timer`) siguen intactos y en verde.

---

## 6. Verificación ejecutada (árbol sin cambios)

| Ejecución | Resultado |
|---|---|
| `bun run typecheck` (`tsgo --noEmit`) | PASS |
| Suite completa (69 archivos, 968 pruebas) | **964 PASS / 4 FAIL** |
| `temporary-avatar-integration.test.tsx` | 18/18 PASS (los 18 previos, sin borrar) |

Los 4 fallos siguen siendo los preexistentes ya identificados en la gate anterior, en
archivos que este gate no tocó: `local-visual-qa` (imports de `./fixtures` en `src/review/`),
`resource-state-integrity` ×2 (`retry: () => {}` en `src/routes/_app/ahora.tsx`) y
`revision6` (`RoomsPane.tsx` importa `@/review/ReviewRoomsPane`).

**Pruebas nuevas de contrato: 0.** No se pueden escribir pruebas de persistencia contra una
operación que no existe en ningún entorno; hacerlo con mocks del RPC probaría el mock, no el
puente. El anexo §7 incluye el mapa de las 12 pruebas obligatorias para la gate ejecutora.

---

## 7. Anexo — parche propuesto (NO APLICADO)

Aplicable sólo cuando (a) el candidato esté aplicado a QA, (b) `onboarding_get_state` y
`set_temporary_avatar` estén desplegadas, y (c) exista evidencia de certificación. Entonces:

**`src/contracts/ports.ts`** — una línea aditiva en `interface Operations`:

```ts
'onboarding.setTemporaryAvatar': Op<M.Mutation & { variant: number }, M.TemporaryAvatarVM>;
```

**`src/contracts/capabilities.json`** — entrada fail-closed hasta la certificación:

```json
{
  "operation": "onboarding.setTemporaryAvatar",
  "group": "onboarding",
  "classification": "NOT_IMPLEMENTED_YET",
  "available": false,
  "reasonCode": "BACKEND_NOT_READY",
  "evidence": null,
  "physicalSubstrate": "profile_temporary_avatars; RPC set_temporary_avatar(smallint)",
  "missing": "RPC desplegada y certificada en el entorno objetivo",
  "phase": "R3/R5"
}
```

**Adaptador** — nuevo `src/v2/onboarding/onboarding-ports.ts`, compuesto **debajo** de
`gatePorts` como `auth-ports.ts` (cableado sin promover disponibilidad):

```ts
case 'onboarding.setTemporaryAvatar': {
  const v = (input as { variant?: unknown } | undefined)?.variant;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 50) return failure('INVALID_INPUT');
  return rpc('set_temporary_avatar', { p_variant: v }); // bearer de la sesión; 400 INVALID_INPUT,
  // REAL_PHOTO_PRESENT → CONFLICT, AUTH_REQUIRED, PROFILE_NOT_FOUND → NOT_FOUND
}
```

**UI** — en `Requirements` (`src/routes/incorporacion/index.tsx`), la elección deja de ser
estado local: `useMutation('onboarding.setTemporaryAvatar')`, `OperationalButton`
(deshabilitado mientras la capability no esté certificada), validación entera `1..50`, y
tras `ok` refrescar `onboarding.getState` (`state.retry`). El reloj **nunca** se calcula en
el cliente: sólo se muestran `startedAt`/`expiresAt`/`remainingSeconds` que devuelve el
servidor. `TemporaryAvatar` no cambia.

**Las 12 pruebas obligatorias** (contra adaptador con transporte falso + `onboarding.getState`
de vuelta): 1 y 50 persisten; 0 y 51 se rechazan antes de la llamada; reload conserva la
variante devuelta por el servidor; refresh la relee; la petición no contiene ningún
timestamp; ACTIVE mantiene estado; EXPIRED no participa; REAL_PHOTO sustituye la
presentación; LEGACY no cambia; un fallo del RPC no deja estado de éxito.

---

## 8. Informe final

```text
GATE =
V2_TEMPORARY_AVATAR_SELECTION_CONTRACT_R1

BACKEND_OPERATION_FOUND = YES — sólo en artefacto candidato QA + harness local
BACKEND_OPERATION_CERTIFIABLE = NO — no desplegada; QA sin objeto (404) y sin canal SQL/DDL; sin transporte de cliente

CLIENT_PORT_ADDED = NO
CAPABILITY_ADDED = NO
ADAPTER_CONNECTED = NO

VARIANT_MIN = 1
VARIANT_MAX = 50
INVALID_VARIANTS_REJECTED = YES — backend candidato (T13: 0 y 51 → INVALID_INPUT); cliente propuesto valida enteros 1..50

SELECTION_PERSISTS = NO — sin backend vivo al que persistir
RELOAD_PRESERVES_SELECTION = NO
SERVER_CLOCK_AUTHORITY_PRESERVED = YES — sin cambios: el cliente no calcula ni inicia nada

TEMP_AVATAR_PUBLIC_PARTICIPATION = ALLOWED_WHILE_ACTIVE — BACKEND_RULE (is_eligible), no live
TEMP_AVATAR_PRIVATE_INITIATION = BLOCKED_WITHOUT_REAL_PHOTO — BACKEND_RULE (candidato) + FRONTEND_CONSERVATIVE_GUARD
PRIVATE_POLICY_SOURCE = BACKEND_RULE (can_initiate_private + trigger private_requests) + FRONTEND_CONSERVATIVE_GUARD; OWNER_DECISION_PENDING

LEGACY_UNOWNED_UNCHANGED = PASS

PREVIOUS_TEMP_AVATAR_TESTS = 18/18 PASS
NEW_CONTRACT_TESTS = 0 — no se prueban mocks de una operación inexistente en vivo
TYPECHECK = PASS
FULL_SUITE = 964/968 (4 fallos preexistentes, en archivos no tocados)

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
FIREBASE_CHANGED = NO
DEPLOY = NO

VERDICT =
V2_TEMPORARY_AVATAR_SELECTION_CONTRACT_R1_BLOCKED
```

---

## 9. Stop

Auditoría entregada y bloqueo documentado con la precondición exacta. No se añadió puerto,
capability ni adaptador porque la operación no es certificable en ningún entorno vivo, y
hacerlo habría creado una certificación falsa. No se tocó QA, Producción, Firebase, ni se
desplegó. No hay nuevo gate iniciado.
