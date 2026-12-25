# MORADO HANDOFF — `is_eligible` como dependencia de Photo

```
gate:   V2_PHOTO_P2_IS_ELIGIBLE_PRODUCTION_DEPENDENCY_HANDOFF_R1
modo:   STRICT READ_ONLY / ULTRA-LIGHT
destino: MORADO (P2 / onboarding-eligibility)
estado: HANDOFF ONLY — no implementa P2, no escribe SQL, no contacta nada
```

## 1. Call site exacto en Photo

| Elemento | Valor |
|---|---|
| Archivo | `approved/src/server/photo/handler.ts` |
| Invocación | línea **108**: `if (!(await isEligible(uid))) return fail('ONBOARDING_REQUIRED', 403);` |
| Implementación | líneas **183–190**, `async function isEligible(actor: string)` |
| Transporte | `POST {SUPABASE_URL}/rest/v1/rpc/is_eligible` |
| Credencial | `apikey` + `Bearer` **service_role** (helper `sr()`, líneas 67–76) |
| Body | `{ "p_uid": "<actor uuid>" }` |
| Respuesta usada | `await response.json() === true` (comparación estricta con booleano) |
| Fail-closed | cualquier `!response.ok` ⇒ `false` ⇒ `403 ONBOARDING_REQUIRED` |
| Alcance | **sólo** la ruta `blur`. La ruta `original` no la usa (usa `photo_authorize_original` para terceros, P2/V2.1) |

No hay otra llamada de Photo a `is_eligible`. `approved/src/server/people/handler.ts`
también la usa, pero no pertenece a Photo.

## 2. Contrato esperado (canónico)

Definición canónica en
`preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql:178-201`.

```sql
public.is_eligible(p_uid uuid) returns boolean
language sql stable security definer set search_path = public
```

Semántica: `true` sólo si el perfil existe, `is_guest = false`,
`access_restricted = false`, `username`/`display_name` ≥ 2 caracteres,
**todas** las exigencias de `onboarding_requirement_state(p_uid)` satisfechas y
existe `onboarding_completions` con `policy_version = current_policy_version()`.
`coalesce(..., false)` ⇒ sin fila devuelve `false`, no `NULL`.

Grants canónicos (líneas 431/439):

```
revoke all on function public.is_eligible(uuid) from public, anon;
grant  execute on function public.is_eligible(uuid) to authenticated, service_role;
```

Photo **sólo necesita el grant a `service_role`**; el grant a `authenticated`
es decisión de P2, no requisito de Photo.

Dependencias de la función: `profiles` (columnas P2), `onboarding_requirement_state(uuid)`,
`onboarding_completions`, `current_policy_version()`. Si falta cualquiera, la
llamada falla (500) y Photo falla cerrado.

## 3. Qué necesita Photo para considerar la dependencia satisfecha

1. La función existe en Production con **esa firma exacta** y devuelve escalar
   `boolean` (no `jsonb`, no fila).
2. `EXECUTE` para `service_role`; las tablas/funciones que lee existen.
3. PostgREST responde `200` con JSON `true` / `false` en
   `POST /rest/v1/rpc/is_eligible` con body `{"p_uid":"<uuid>"}`.
4. Comportamiento: actor elegible ⇒ `true`; actor no elegible ⇒ `false`
   (no error, no `null`).
5. `current_policy_version()` devuelve una versión no nula en Production.
6. Prueba read-only acordada por el dueño con un actor de prueba autorizado.

No se exige cambiar Photo, ni adaptar `handler.ts`, ni añadir fallback.

## 4. Qué NO necesita Photo

| No necesario | Por qué |
|---|---|
| `person_card`, `product_rules`, `profile_privacy`, `presence_leases`, UI de onboarding | Photo sólo consume `is_eligible` |
| RPC de reveal (`photo_authorize_original`, `photo_*_reveal`) | Reveal es `V2.1 / DEFERRED` |
| Grant `authenticated` de `is_eligible` | El handler llama con `service_role` |
| Implementar o duplicar `is_eligible` en Photo | Sería un segundo contrato |
| P2 aplicado antes de P1/worker | P1 y el worker no invocan `is_eligible` (ver §5) |
| Cambiar la ruta `original` o el VM | No dependen de eligibility en Photo |

## 5. Orden requerido — corrección

La secuencia propuesta:

```
P2 is_eligible ready → Photo P1 apply → worker → blur presentation smoke
```

es **válida pero no estrictamente necesaria** según los artifacts:

- P1 no contiene `is_eligible` ni la invoca.
- El worker (procesamiento) no la invoca.
- Sólo el smoke de **presentación** (`/api/photo/blur`) la requiere.

Orden real:

```
P2 readiness  ──────────────┐   (puede ir en paralelo; no bloquea P1)
Photo P1 apply → verifier ──┤
worker (P1D + host) ────────┤
                            └─► blur presentation smoke (exige P2)
```

Es decir: **P2 es precondición del smoke de presentación, no del apply de P1
ni del worker.** Aplicar P1 primero es seguro: el vertical queda inerte y
fail-closed (`403 ONBOARDING_REQUIRED`) hasta que P2 exista. Si el dueño prefiere
una secuencia lineal, P2 primero también es correcta.

## 6. Hard stop exacto

Antes del blur presentation smoke:

```
POST /rest/v1/rpc/is_eligible   body {"p_uid":"<actor elegible autorizado>"}
```

- `200` + `true` ⇒ dependencia satisfecha.
- `200` + `false` para un actor que debería ser elegible ⇒ **STOP**
  (`P2_IS_ELIGIBLE_BEHAVIOR_MISMATCH`), no tocar Photo.
- `404` / `PGRST202` (función no encontrada) ⇒ **STOP**
  (`P2_IS_ELIGIBLE_ABSENT`). Si acaba de crearse, pedir a MORADO recargar el
  schema cache de PostgREST; no cambiar Photo.
- `401/403` ⇒ **STOP** (`P2_EXECUTE_GRANT_MISSING`): falta grant a `service_role`.
- `500` o error de dependencia (`onboarding_*`, `current_policy_version`) ⇒
  **STOP** (`P2_DEPENDENCY_BROKEN`).
- `200` con algo distinto de booleano (`null`, objeto, string) ⇒ **STOP**
  (`P2_RESPONSE_SHAPE_INVALID`); el handler lo trataría como `false` y la
  presentación quedaría bloqueada con un diagnóstico engañoso.
- `true` para un actor invitado/restringido ⇒ **STOP** de seguridad
  (`P2_ELIGIBILITY_OVERPROMISE`).

Prohibido como “solución”: editar `handler.ts`, añadir un fallback, crear otra
función con otro nombre, o sembrar elegibilidad a mano.

## 7. Referencias (no duplicadas)

- P1 candidate: `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_CANONICAL_CANDIDATE.sql`
- Worker package: `preserved/v2-photo-worker-host-provisioning-operations-prep-r1-20261103/`
- Cutover readiness: `preserved/v2-photo-production-cutover-readiness-delta-r1-20261103/`
- P2 canonical: `preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql`
- Estado P2: `preserved/v2-production-promotion-master-ledger-current-state-reconciliation-r1-20261103/`

## 8. Estado

```
P2_IMPLEMENTED_BY_THIS_GATE   = NO
SQL_WRITTEN                   = NO
SQL_EXECUTED                  = NO
PRODUCTION_CONTACTED          = NO
QA_CONTACTED                  = NO
SOURCE_CHANGED                = NO
```
