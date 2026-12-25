# NAMED GAPS — RLS / GRANTS / REALTIME

```text
GATE = V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
REGLA = registrar, no resolver
```

## 1. Resueltos por este gate (candidato preparado, NO ejecutado)

| Gap | Estado | Qué se produjo |
|---|---|---|
| `PRODUCTION_RLS_GRANTS_CANDIDATE_MISSING` | `RESOLVED_BY_THIS_GATE` | `PRODUCTION_RLS_GRANTS_CANDIDATE.sql` + verifier + rollback. No aplicado. |
| `REALTIME_PUBLICATION_CANDIDATE_MISSING` | `RESOLVED_BY_THIS_GATE` | `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql` + verifier + rollback. No aplicado. |
| `WORKER_TYPE_SAFETY_GAP` | `RESOLVED_BY_LATER_GATE` | `V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1 = PHOTO_WORKER_TYPE_SAFETY_CANONICAL_CERTIFIED`. No se editó el bundle histórico. |
| `ROOMS_IS_PUBLIC_PREDICATE_RECONCILIATION` | `RESOLVED_DECISION` | Se usa el predicado canónico S4 (`is_active AND is_public`) después de M01; documentado en matriz §5.2. |
| `MESSAGES_LEGACY_MESSAGE_ID_GUARD` | `RESOLVED_CONDITIONAL_DDL` | El guard `legacy_message_id IS NULL` se aplica sólo si la columna existe; M02 no la crea. Documentado en matriz §5.3. |

## 2. Abiertos dentro del alcance

### PRODUCTION_CATALOG_CAPTURE_PENDING

| Campo | Contenido |
|---|---|
| Estado | `OPEN / INHERITED` |
| Impacto | Sin P00 no se sabe si Production ya tiene policies legacy en `profiles`/`rooms`/`messages`. El candidato P04 **aborta** si encuentra policies SELECT/INSERT/UPDATE extra. Tampoco se sabe si `messages` ya es miembro de `supabase_realtime`. |
| Bloquea | Ejecución de P04 y P05 |
| Dueño | Owner / ventana de Production |
| Resolución | Ejecutar `PRE-01` read-only y comparar con `PRE-05`; revisar `pg_policies`, `pg_class.relrowsecurity`, grants y `pg_publication_tables`. |

### PRODUCTION_AUTHORIZATION_PENDING

| Campo | Contenido |
|---|---|
| Estado | `OPEN / INHERITED` |
| Impacto | Ningún paso de este paquete puede ejecutarse |
| Bloquea | P04, P05, P06 |
| Dueño | Owner |
| Resolución | Autorización escrita por paso/ventana, con rollback aceptado |

### P0_SUBSTRATES_DESIGN_ONLY

| Campo | Contenido |
|---|---|
| Estado | `OPEN / INHERITED` |
| Impacto | `blocks`, `reports`, `profile_privacy`, onboarding y `product_rules` provienen de ART01/02/04/05/06, marcados `DESIGN_ONLY_NOT_EXECUTED`. P04 los referencia y verifica, pero no los certifica. |
| Bloquea | Declarar P04 “certificado end-to-end” |
| Dueño | Owner / QA |
| Resolución | Certificar en QA o aceptar explícitamente el riesgo de diseño |

### REALTIME_QA_NOT_CERTIFIED

| Campo | Contenido |
|---|---|
| Estado | `OPEN / NEW` |
| Impacto | `messages` es dependencia funcional del chat Principal, pero **no hay evidencia QA de entrega Realtime** (sólo schema/RLS/mensajes). El ledger ya marcaba `NOT_CERTIFIED`. |
| Bloquea | Declarar P05 “certificado”; no bloquea preparar el candidato |
| Dueño | QA / Owner |
| Resolución | Abrir un gate QA de Realtime: dos sesiones, INSERT/UPDATE en `principal`, verificar evento y RLS; registrar payload y latencia |

### MESSAGE_REACTIONS_RLS_NOT_CERTIFIED

| Campo | Contenido |
|---|---|
| Estado | `OPEN / NEW` |
| Impacto | El chat se suscribe a `message_reactions`, pero su policy legacy sólo comprueba `messages.deleted_at`, no sala activa/pública. No se añade a la publication ni se toca su RLS. |
| Bloquea | Realtime de reacciones; no bloquea mensajes |
| Dueño | QA / Owner |
| Resolución | Certificar policies/grants de `message_reactions` y luego evaluar P05.1 |

### BLOCKS_REALTIME_DEFERRED_REPLICA_IDENTITY

| Campo | Contenido |
|---|---|
| Estado | `OPEN / NEW` |
| Impacto | `blockService` se suscribe a `blocks` con `event: '*'`; sin `REPLICA IDENTITY FULL`, los DELETE filtrados no son fiables. No es requisito del chat MVP. |
| Bloquea | Realtime cross-session de la lista de bloqueados |
| Dueño | QA / Owner |
| Resolución | Certificar Realtime de blocks y decidir replica identity; no se cambia en P05 |

### MESSAGES_REPLICA_IDENTITY_UNVERIFIED

| Campo | Contenido |
|---|---|
| Estado | `OPEN / INFO` |
| Impacto | P05 no cambia `REPLICA IDENTITY`. El chat usa INSERT/UPDATE; el UPDATE no necesita FULL para el filtro por `room_id`, pero no está medido en Production. |
| Bloquea | Nada por sí mismo; queda como INFO del verifier |
| Dueño | P00 |
| Resolución | Capturar `pg_class.relreplident` para `messages`; si se necesitan DELETE filtrados, abrir paso separado |

### PROFILE_RLS_POLICY_WINDOW

| Campo | Contenido |
|---|---|
| Estado | `OPEN / NEW` |
| Impacto | P01A revoca el SELECT de tabla de `profiles`. Si Production no tiene ya policy SELECT/UPDATE válida, las lecturas quedan denegadas hasta P04. |
| Bloquea | Una ventana P01A sin P04 inmediato |
| Dueño | Owner / operador de ventana |
| Resolución | Aplicar las policies de `profiles` de P04 en la misma ventana que P01A, o posponer P01A |

### LEGACY_POLICY_CLEANUP_REQUIRED_IF_PRESENT

| Campo | Contenido |
|---|---|
| Estado | `OPEN / CONDITIONAL` |
| Impacto | Si P00 encuentra policies SELECT/INSERT/UPDATE extra en `profiles`, `rooms` o `messages`, el candidato P04 aborta. Una policy permisiva extra se OR-ea y anula el cierre. |
| Bloquea | P04 hasta revisión/limpieza |
| Dueño | Owner / P00 |
| Resolución | Revisar nombres y predicados; si procede, preparar un paso de limpieza separado con su propio verifier/rollback. No se incluye limpieza a ciegas en P04. |

### PROFILES_POLICY_NAME_EVIDENCE_DRIFT

| Campo | Contenido |
|---|---|
| Estado | `OPEN / TRACEABILITY` |
| Impacto | R4/QA differential usan `profiles_select_self_or_visible`; un verifier antiguo usa `profiles_select_visible` y figura como no ejecutado. El candidato usa el nombre R4 y aborta si aparece el otro. |
| Bloquea | Nada funcional; afecta trazabilidad |
| Dueño | QA / documentación |
| Resolución | Alinear el verifier histórico o registrar la decisión; no crear dos policies |

### BUNDLE_PHASE_NUMBERING_DRIFT

| Campo | Contenido |
|---|---|
| Estado | `OPEN / TRACEABILITY` |
| Impacto | `DEPENDENCY_ORDER.md` del bundle histórico numera RLS/Realtime como P05/P06 en una tabla, pero como P04/P05 en sus secciones y en `STATUS.json`. |
| Bloquea | Nada si se usa este delta; puede confundir al operador |
| Dueño | Owner |
| Resolución | Usar P04/P05 de este delta; no editar el bundle histórico |

## 3. Abiertos fuera de este gate (heredados, no se resuelven aquí)

| Gap | Estado | Nota |
|---|---|---|
| `PHOTO_WORKER_HOST_NOT_ASSIGNED` | OPEN | Fuera de RLS/Realtime |
| `NORMS_OWNER_DECISION_PENDING` | OPEN | No es SQL |
| `EMAIL_CONFIRMATION_CONFIG_PENDING` | OPEN | No es SQL |
| `PHOTO_BLOCK_INVALIDATION_NOT_CERTIFIED` | OPEN | Photo/QA |
| `AUTH_PROFILE_TRIGGER_QA_EVIDENCE_MISSING` | OPEN | P03G |
| `MASTER_LEDGER_STALE` | OPEN | Trazabilidad |
| `R2_VERIFIER_CONTRACT_DRIFT` | OPEN / CIAN | No añadir `messages.is_historical` |

## 4. Resumen

```text
RESOLVED_BY_THIS_GATE       = 2 (RLS candidate, Realtime candidate)
RESOLVED_AS_DECISION        = 2 (rooms predicate, legacy_message_id guard)
RESOLVED_BY_LATER_GATE      = 1 (worker type safety)
OPEN_IN_SCOPE               = 11
OPEN_OUT_OF_SCOPE_HERITED   = 7
```

El paquete prefiere un candidato fail-closed con huecos nombrados a un SQL que
“parezca completo” y abra superficie no certificada.
