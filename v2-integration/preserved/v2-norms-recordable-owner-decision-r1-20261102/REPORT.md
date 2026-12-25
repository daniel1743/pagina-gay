# V2_NORMS_RECORDABLE_QA_CLOSURE_R1 — OWNER DECISION PACKAGE

```
gate:            V2_NORMS_RECORDABLE_QA_CLOSURE_R1
classification:  QA_CANDIDATE + OWNER_DECISION_REQUIRED
fecha:           2026-11-02
QA project:      lbabocnkvdxjuddbaarn
Production:      uvggszuvxdrdbaaedqyr — NO TOCADO
applied:         NO
verdict:         NORMS_RECORDABLE_BLOCKED_BY_VERSION_APPROVAL
```

## Resultado en una frase

El sustrato de onboarding **no** registra Normas: no existe versión vigente de
Normas, ni tabla de recibos, ni operación de aceptación. No se asumió que
aceptar la Política equivale a aceptar las Normas y **no se inventó ninguna
versión**. Se preparó el paquete completo —one-paste QA con placeholder
fail-closed, rollback, verificador read-only y candidato de contrato— para que
el owner sólo tenga que aprobar la versión y ejecutar.

## Sustrato medido en QA (read-only, 2026-11-02)

| Objeto | Medición |
|---|---|
| `platform_settings` | `age_rule = 18_PLUS_V1`, `community_policy = 2026-10-28`, `photo_rules = 2026-10-28` |
| `platform_settings['norms']` | **NO EXISTE** |
| `public.onboarding_norms_receipts` | **NO EXISTE** |
| RPC `onboarding_accept_norms` | **NO EXISTE** |
| RPC de onboarding presentes | `onboarding_accept_policy_age`, `onboarding_complete`, `onboarding_get_state`, `onboarding_requirement_state` |
| Claves de `onboarding_requirement_state` | `auth_confirmation`, `age`, `policy`, `photo` — **sin `norms`** |
| `onboarding_get_state().stage` | `auth_confirmation` → `age_policy` → `photo`/`processing` → `complete`; **sin `norms`** |
| `is_eligible(uuid)` | deriva de `onboarding_requirement_state`; al no existir `norms`, no puede exigirlo |

Comprobación: OpenAPI de PostgREST (`GET /rest/v1/`) lista
`/rpc/onboarding_accept_policy_age`, `/rpc/onboarding_complete`,
`/rpc/onboarding_get_state`, `/rpc/onboarding_requirement_state` y **ninguna**
ruta de Normas. `platform_settings` se leyó con `service_role` sólo para
inspección; no se escribió nada.

## Por qué no se puede cerrar sin owner

La regla del gate es explícita:

> `NO asumir que aceptar Policy equivale automáticamente a aceptar Normas.`
> `NO inventar una versión legal.`

Aceptar Policy (`onboarding_accept_policy_age`) crea un recibo de política y
edad, no de Normas. Hacer que `policy` satisfaga `norms` sería una equivalencia
legal no autorizada. Poner una versión como `2026-10-28` o `v1` sería inventar
la versión. Por eso:

```
OWNER_DECISION_REQUIRED = NORMS_VERSION_APPROVAL
```

## Paquete preparado (no aplicado)

| Artefacto | Estado |
|---|---|
| `QA_NORMS_RECORDABLE_ONEPASTE.sql` | Listo; `begin/commit`; preflight y postcondiciones fail-closed; placeholder `<<NORMS_VERSION>>` |
| `QA_NORMS_ROLLBACK.sql` | Listo; restaura ART05 exacto y elimina tabla/función/setting |
| `VERIFIER_READ_ONLY.sql` | Listo; sólo SELECT y catálogo |
| `CONTRACT_CANDIDATE.md` | Cambios exactos en ports/models/onboarding-ports/presentation-rules/ruta/manifiesto/tests |
| `CURRENT_STATE.json` | Foto del sustrato medido |
| `STATUS.json` | Estado del frente |

Diseño del recibo:

- `user_id uuid primary key references profiles(id) on delete cascade`.
- `norms_version text not null` validada contra `current_norms_version()`.
- `accepted_at timestamptz not null default now()` — reloj **del servidor**.
- `client_mutation_id text not null` con longitud mínima 8.
- `authenticated` **sin** SELECT/INSERT/UPDATE/DELETE de tabla; la única
  lectura es la proyección `onboarding_requirement_state` /
  `onboarding_get_state`.
- Idempotente por PK: reintento actualiza `accepted_at` y devuelve el estado.
- La RPC exige age/policy vigentes antes de aceptar Normas.
- `is_eligible` y `onboarding_complete` heredan la exigencia sin cambios.

Orden objetivo:

```
AGE/POLICY → NORMS ACCEPTED + RECEIPT → PHOTO → ONBOARDING_COMPLETE → ELIGIBLE
```

## Efecto declarado al aplicar

Al añadirse la clave `norms`, **todos** los usuarios existentes quedan
inelegibles hasta aceptar la versión vigente. Es el comportamiento buscado por
el gate y debe comunicarse al owner antes de ejecutar en QA.

## Banderas

```
PRODUCTION_CHANGED = NO
DEPLOY             = NO
PUSH               = NO
SQL_APPLIED        = NO
INVENTED_VERSION   = NO
POLICY_EQUATED_TO_NORMS = NO
CONTRACT_CHANGED   = NO
```

## Estado del frente

```
NORMS_FRONT_STATUS       = BLOCKED_OWNER_DECISION
NORMS_BLOCKED_BY         = OWNER_DECISION_REQUIRED = NORMS_VERSION_APPROVAL
NORMS_RESUME_WHEN        = owner entrega la versión legal aprobada/publicada de Normas
NORMS_NEXT_EXACT_ACTION  = owner reemplaza <<NORMS_VERSION>> en QA_NORMS_RECORDABLE_ONEPASTE.sql, lo ejecuta una vez en lbabocnkvdxjuddbaarn y corre VERIFIER_READ_ONLY.sql
```
