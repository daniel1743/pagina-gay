# V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1

> **Continuación:** `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` aplicó los
> dos repairs en QA y cerró el gate. Evidencia post-SQL (97/97 PASS) en
> `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/`.
> Estado: `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CERTIFIED`.

```
gate:        V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1
classification: QA_ONLY
fecha:       2026-11-02
QA project:  lbabocnkvdxjuddbaarn
Production:  uvggszuvxdrdbaaedqyr — NO TOCADO
verdict:     V2_MVP_PROFILE_PEOPLE_SAFETY_QA_PARTIAL
```

## Resultado en una frase

Perfil, Personas y seguridad mínima quedaron **implementados y medidos vivos**
(83 checks, 81 PASS); hay dos fallos acotados: una fuga de privacidad **de
tabla** que el puerto no expone pero PostgREST sí (`authenticated` puede leer
`email` de otra fila visible en `public.profiles`) y una denuncia aceptada con
un UUID de perfil inexistente. El candidato de Producción que revoca SELECT de
tabla y concede sólo columnas seguras quedó preparado, **no aplicado**.
`block`/`unblock` quedaron `CERTIFIED_AVAILABLE`; `report`, Perfil y Personas se
retienen.

## Precheck exigido

| Campo | Valor |
|---|---|
| `QA_PROJECT_REF` | `lbabocnkvdxjuddbaarn` |
| `PROFILE_TABLES` | `public.profiles`, `public.profile_photo_versions`, `public.profile_privacy` |
| `PEOPLE_SUBSTRATE` | `public.profiles` + `public.profile_privacy` + `public.blocks` + `is_eligible(uuid)` + `person_card(uuid)`; sin RPC canónica de listado |
| `BLOCK_SUBSTRATE` | `public.blocks` + `safety_block(uuid,text)` + `safety_unblock(uuid,text)` + `safety_blocked_between(uuid,uuid)`; trigger de solicitudes |
| `REPORT_SUBSTRATE` | `public.reports` + `safety_report(text,uuid,text,text,text)` + `product_rules.report_categories` |
| `PROFILE_PORTS` | `approved/src/v2/profile-people-safety-ports.ts` (`profile.getOwn`, `profile.updateOwn`, `profile.get`); `approved/src/server/profile/update-handler.ts` + `route.ts` |
| `PEOPLE_PORTS` | `profile-people-safety-ports.ts` + `approved/src/server/people/handler.ts` + `route.ts` + `shared/people-list-path.ts` |
| `SAFETY_PORTS` | `profile-people-safety-ports.ts` sobre RPC `safety_*` |
| `PROFILE_CAPABILITIES_CURRENT` | `profile.getOwn`, `profile.updateOwn`, `profile.get`: `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` |
| `PEOPLE_CAPABILITIES_CURRENT` | `people.list`: `NOT_IMPLEMENTED_YET`, `available:false` |
| `SAFETY_CAPABILITIES_CURRENT` | `safety.block`, `safety.unblock`: `CERTIFIED_AVAILABLE`; `safety.report`, `safety.listBlocked`, `safety.listOwnReports`: `available:false` |

Hallazgo de precheck: no existía RPC de actualización de perfil ni RPC de
listado de Personas. Se cerraron sin DDL con un endpoint de servidor para
`profile.updateOwn` y otro para `GET /api/people/list`; ambos derivan la
identidad del bearer y usan `service_role` sólo en servidor.

## Operaciones del gate

| Operación | Sustrato | Puerto | Prueba viva | RLS/backend | Capability |
|---|---|---|---|---|---|
| `profile.getOwn` | `person_card` + `onboarding_get_state` | Sí | PASS: id propio, nombre, foto blurred, onboarding complete, sin email ni rutas | Propio; sin PII | Retenida |
| `profile.updateOwn` | `PATCH /api/profile/update` (servidor) | Sí | PASS: displayName/bio/city persistidos; foráneo/ID/protegidos rechazados | A→A 200/1 fila; A→B 200/0 filas; protegidos 403 | Retenida |
| `profile.get` | `person_card` | Sí | PASS: B visible, foto blurred, sin email/rutas/recibos | Público autenticado | Retenida |
| `people.list` | `GET /api/people/list` + `person_card` | Sí | PASS: sólo B elegible; C restringido fuera; hidden y bloqueo filtran; legacy fuera; sin PII; 401 sin sesión; 403 inelegible | Servidor exige elegibilidad y filtra | Retenida (reconciliación del asistente) |
| `safety.block` | `safety_block` | Sí | PASS: creado, idempotente, auto-bloqueo y target inexistente rechazados, bloqueo bilateral, interacción `BLOCKED` | Blocker de `auth.uid()`; INSERT falsificado 403 | `CERTIFIED_AVAILABLE` |
| `safety.unblock` | `safety_unblock` | Sí | PASS: borra fila, idempotente, descubre de nuevo, no resucita permisos | Actor de `auth.uid()` | `CERTIFIED_AVAILABLE` |
| `safety.report` | `safety_report` | Sí | **FAIL acotado**: reporter/target/categoría/timestamp/estado e idempotencia PASS; target inexistente **aceptado** | Reporter de `auth.uid()`; INSERT falsificado 403; sin validación de existencia del target | Retenida |

## Pruebas RLS / backend

| Prueba | Esperado | Medido |
|---|---|---|
| A actualiza su `display_name` directo | ALLOW | 200, 1 fila |
| A actualiza `display_name` de B | DENY | 200, **0 filas**; B intacto |
| A intenta `access_restricted/is_guest/profile_visible/email` | DENY | 403 `42501`; valores intactos |
| Anónimo lee `profiles` | DENY | 401 `42501` |
| Authenticated lee `email` de B por tabla directa | DENY | **ALLOW: 200 con email** (FAIL) |
| `people.list` sin sesión | DENY | 401 `AUTH_REQUIRED` |
| `people.list` con actor restringido | DENY | 403 `ONBOARDING_REQUIRED` |
| `people.list` elegible | ALLOW | Sólo B, sin C, sin legacy |
| `hidden_from_discovery=true` | Excluido | 0 resultados |
| Bloqueo A↔B | Excluidos ambos | 0/0 resultados; `safety_blocked_between` true |
| `safety_report` con reporter falsificado directo | DENY | 403 |
| `safety_report` con categoría inválida | DENY | `INVALID_INPUT` |
| `safety_report` con UUID de perfil inexistente | DENY | **ALLOW: crea fila; se borra en limpieza** (FAIL) |
| Target/reporter mutan estado o borran denuncia | DENY | 403; estado sigue `received` |

## Hallazgos (los dos FAIL)

### 1. Privacidad de tabla (P0)

```
PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED
expected: false
actual:   true

GET /rest/v1/profiles?select=id,email&id=eq.<B>
Authorization: Bearer <JWT de A>
→ 200 [{"id":"<B>","email":"<email de B>"}]
```

- La operación `profile.get` **no** lo expone (`person_card` proyecta sólo
  `PersonVM`), y `people.list` tampoco.
- La fuga es de la tabla: `authenticated` conserva `SELECT` de tabla, que
  incluye `email`.
- `PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` revoca SELECT/UPDATE de tabla y
  concede sólo columnas públicas + `display_name,bio,city`. No aplicado.

### 2. Report target inexistente (integridad, retiene `safety.report`)

```
REPORT_INVALID_TARGET_DENIED
expected: false
actual:   true
```

`safety_report('profile', '00000000-0000-4000-8000-000000000099', ...)` crea una
fila huérfana. El adapter valida forma UUID, pero el backend no valida
existencia/visibilidad del target. `safety.block` sí rechaza el mismo UUID.
Cerrarlo exige RLS/validación en la RPC o en `reports`; QA no tiene canal DDL.
La fila se eliminó en la limpieza.

## Seguridad mínima: matriz de bloqueo

| Prueba | Resultado |
|---|---|
| `A_SEES_B_IN_PEOPLE` antes del bloqueo | Sí |
| `B_SEES_A_IN_PEOPLE` antes del bloqueo | Sí |
| `A_CAN_OPEN_B_PUBLIC_PROFILE` bloqueado | Sí (perfil público sigue abierto) |
| `B_CAN_OPEN_A_PUBLIC_PROFILE` bloqueado | Sí |
| `B_CAN_INTERACT_WITH_A` bloqueado | No: `requests_send` → `BLOCKED` |
| `A_SEES_B_IN_PEOPLE` bloqueado | No |
| `B_SEES_A_IN_PEOPLE` bloqueado | No |
| Desbloqueo | Filas 0, descubrimiento restaurado; foto no tocada |

## Reportes

- Una sola fila por `clientMutationId`; reintento devuelve el mismo id.
- Reporter derivado de `auth.uid()`, nunca del body.
- Categoría validada contra `product_rules.report_categories`; inválida → `INVALID_INPUT`.
- `created_at` del servidor; estado inicial `received`.
- Target y reporter no pueden PATCH/DELETE la denuncia (403).
- **Target inexistente aceptado**: no cumple el contrato; capability retenida.

## Regresión

```
bun run typecheck   → limpio
bun run test        → 73 archivos, 1022 tests, 1022 PASS
```

La primera pasada completa tuvo un fallo intermitente en
`chat-message-actions.test.tsx` (8/8 PASS al repetirlo). La suite final quedó
verde. No se tocaron fixtures de Chat/OPIN.

## Limpieza

```
TEST_USERS_REMAINING    = 0
TEST_PROFILES_REMAINING = 0
TEST_BLOCKS_REMAINING   = 0
TEST_REPORTS_REMAINING  = 0
TEST_STORAGE_REMAINING  = 0
```

Los tres actores, sus fotos originales/blurred, su `profile_privacy`, bloques y
las dos denuncias (válida y huérfana) fueron eliminados. No se tocaron
usuarios/fotos/fixtures ajenos ni datos históricos.

## Candidato de Producción (preparado, NO aplicado)

| Artefacto | Estado |
|---|---|
| `PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | Listo, idempotente, con postcondiciones fail-closed |
| `READ_ONLY_VERIFIER.sql` | Sólo SELECT; mide grants, RLS, RPCs y columnas |
| `ROLLBACK.sql` | Restaura la foto QA medida; nota para capturar la foto de Production |
| `MANIFEST_PROMOTION.json` | r10.2; 2 operaciones promovidas; report/perfil/Personas retenidas |
| `ACTOR_MATRIX.json` | A/B/C con acciones y borrado |

Clasificación: `PRODUCTION_CANDIDATE` — **readiness: ready, not applied**.
El candidato cubre la fuga de email; no cubre la validación de target de
`safety.report` (requiere cambio de RPC/RLS y no se aplicó).

## P0 restante real

1. `public.profiles` permite a `authenticated` leer `email` de filas visibles
   por PostgREST directo. Cerrar aplicando el candidato de privilegios antes de
   promover Perfil/Personas en Production.

## V2.1

- `safety.report`: validar en backend que el target exista y sea visible para
  el reporter. Mientras tanto la operación queda cerrada en el manifiesto.

## Banderas de alcance

```
CHAT_OPIN_FIXTURES_TOUCHED = NO
PHOTO_PIPELINE_TOUCHED     = NO
FIREBASE_TOUCHED           = NO
QA_CHANGED                 = YES (sólo datos desechables, ya eliminados)
PRODUCTION_CHANGED         = NO
DEPLOY                     = NO
```

## Veredicto

```
V2_MVP_PROFILE_PEOPLE_SAFETY_QA_PARTIAL
```
