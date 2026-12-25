# V2 — RLS / GRANTS / REALTIME CANDIDATE PREP R1

```text
GATE    = V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
FECHA   = 2026-11-03
AGENTE  = MORADO / AGENTE 2
MODO    = LOCAL / READ_ONLY DISCOVERY + CANDIDATE_SQL_ONLY
TARGET  = Production uvggszuvxdrdbaaedqyr (NO CONTACTADO)
QA      = lbabocnkvdxjuddbaarn (NO CONTACTADO EN ESTE GATE)
```

## 1. Qué se hizo

Se resolvieron localmente los dos gaps nombrados del Master Bundle:

```text
PRODUCTION_RLS_GRANTS_CANDIDATE_MISSING
REALTIME_PUBLICATION_CANDIDATE_MISSING
```

Se produjeron candidatos SQL canónicos, verifiers read-only y rollbacks
clasificados. **No se ejecutó SQL, no se contactó Production, no se contactó QA,
no se hizo deploy ni push.**

También se registró el cambio de estado externo:

```text
WORKER_TYPE_SAFETY_GAP = RESOLVED_BY_LATER_GATE
V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1 = PHOTO_WORKER_TYPE_SAFETY_CANONICAL_CERTIFIED
```

El bundle histórico **no se editó**.

## 2. Decisiones de evidencia

| Decisión | Evidencia | Efecto |
|---|---|---|
| `profiles` usa `profiles_select_self_or_visible` | R4 + QA differential + repair final (comportamiento) | El candidato aborta si aparece `profiles_select_visible`, para no dejar dos policies permisivas |
| `rooms_select_active` usa `is_active AND is_public` | Migración canónica S4 + M01; QA usaba sólo `is_active` porque `is_public` no existía | Predicado más cerrado; el adaptador QA ya filtraba `is_public` |
| `messages` INSERT usa la policy QA foundation | S2 38/38 + reconciliación Principal500 | Se conservan guards de procedencia y elegibilidad |
| `legacy_message_id` se comprueba condicionalmente | M02 no crea esa columna en Production | Si no existe, no hay guard que aplicar; si existe, se exige NULL |
| Realtime añade sólo `messages` | `supabaseChatService.js:295-331` | `message_reactions`, `blocks`, `notifications`, presence y private chat quedan diferidos |
| `blocks`/`reports`/onboarding/privacy/rules/Photo no se duplican | Sus propios artefactos ya contienen RLS/grants | P04 sólo verifica su presencia y estado |

## 3. Archivos

| Archivo | Función |
|---|---|
| `README.md` | Este documento |
| `RLS_GRANTS_OBJECT_MATRIX.md` | Matriz de 29 entradas: objetos, fuentes, hashes, RLS, policies, grants, acción, verifier, rollback, confianza |
| `PRODUCTION_RLS_GRANTS_CANDIDATE.sql` | P04: 5 policies + grants fail-closed de `rooms`/`messages`; NO ejecutado |
| `PRODUCTION_RLS_GRANTS_VERIFIER_READONLY.sql` | P04 post-verifier read-only |
| `PRODUCTION_RLS_GRANTS_ROLLBACK.sql` | P04 rollback manual: sólo retira policies; no restaura grants |
| `REALTIME_REQUIREMENTS_MATRIX.md` | Objetos requeridos, diferidos y no certificados |
| `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql` | P05: añade sólo `messages` a `supabase_realtime`; NO ejecutado |
| `PRODUCTION_REALTIME_PUBLICATION_VERIFIER_READONLY.sql` | P05 post-verifier con `publication/schema/table/expected/actual/pass` |
| `PRODUCTION_REALTIME_PUBLICATION_ROLLBACK.sql` | P05 rollback manual con doble confirmación |
| `MASTER_BUNDLE_RLS_REALTIME_DELTA.md` | Inserción P04/P05 sin editar el bundle histórico |
| `NAMED_GAPS.md` | Gaps resueltos, abiertos y heredados |
| `STATUS.json` | Estado legible por máquina |
| `SHA256SUMS.txt` | Hashes del paquete |

## 4. Orden de ejecución (futuro, no autorizado)

```text
P00  catálogo read-only
P01A PPS-01 profiles privilegios
      └─ si no hay policy válida, aplicar policies de profiles de P04 en la misma ventana
P01B M03 profiles.email
P01C M04 profiles.access_restricted
P01D M01 rooms.is_public
P01E M02 messages compat
P02A Photo P1
P03A ART01 product_rules
P03B ART02 blocks/reports/safety
P03C ART04 presence_leases
P03D ART05 onboarding/is_eligible
P03E ART06 profile_privacy/person_card
P03F PPS-04 safety target
P03G AUTH-03 trigger de alta
P04  ESTE PAQUETE — RLS/grants
P05  ESTE PAQUETE — Realtime `messages`
P06  ventana de verificación completa
P07  cierre/autorización
```

## 5. Condiciones de STOP

- Cualquier `P04_ABORT[...]` o `P05_ABORT[...]`.
- Cualquier FAIL en los verifiers.
- Policies legacy extra en `profiles`, `rooms` o `messages`.
- `profiles_select_visible` presente.
- Publication `supabase_realtime` ausente o `FOR ALL TABLES`.
- `messages` sin RLS, sin `messages_select_public` o sin SELECT authenticated.
- Falta de autorización escrita del Owner.
- Cualquier intento de ejecutar Storage/Photo worker/Norms/QA/private chat fuera de alcance.

## 6. Resultado

```text
RLS_GRANTS_CANDIDATE = READY_NOT_EXECUTED
REALTIME_CANDIDATE   = READY_NOT_EXECUTED
PRODUCTION_CONTACTED = NO
SQL_EXECUTED         = NO
QA_CHANGED           = NO
DEPLOY               = NO
PUSH                 = NO
FINAL_VERDICT        = PARTIAL / NAMED_RLS_REALTIME_GAPS
```

Los candidatos están preparados, pero el veredicto es **PARTIAL** porque:

1. P00 no se ejecutó; el estado real de Production es desconocido.
2. No hay certificación QA de entrega Realtime para `messages`.
3. `message_reactions` y `blocks` quedan diferidos por RLS/replica identity.
4. Varios substratos P0 siguen `DESIGN_ONLY_NOT_EXECUTED`.
5. Existe drift de numeración en el bundle histórico y de nombre de policy de
   `profiles`; ambos quedan registrados sin reescribir evidencia.
