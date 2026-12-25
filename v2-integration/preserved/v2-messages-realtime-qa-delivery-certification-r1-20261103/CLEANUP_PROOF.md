# CLEANUP PROOF — fixtures sintéticos

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`
**Fuente:** `CLEANUP_PROOF.json` (16:28:37.394Z, re-ejecutado tras ampliar la lista a **todos** los ids)
**Script:** `tools/qa-cleanup-proof.mjs`

---

## 1. Inventario exacto de fixtures

| Tipo | Cantidad | IDs |
|---|---|---|
| Usuarios/actores | 10 | `def383a4…`, `ec1690cb…`, `65e389ab…`, `92c606f6…`, `70a393fb…`, `9298ae46…`, `b514c9f8…`, `8bc47871…`, `ef99b2ca…`, `e4ba11e2…` |
| Mensajes | 6 | `8e1aa09c…`, `67ad7c74…`, `e3e1fff4…`, `802931d2…`, `77530603…`, `59ce28f7…` |
| Profiles | 1+ | verificados por los 10 user ids |
| `profile_photo_versions` | 4 | `eaa1ab71…`, `aaa1b183…`, `061f582d…`, `989f1dad…` |
| `onboarding_completions` | 1+ | verificados por los 10 user ids |
| `onboarding_policy_receipts` | 1+ | verificados por los 10 user ids |

Los ids completos están en `REALTIME_RUN_RESULT.json` (corrida certificada) y en
`tools/qa-cleanup-proof.mjs` (lista consolidada de todos los intentos).

## 2. Verificación posterior

| Consulta | Resultado |
|---|---|
| `messages` por los 6 ids | HTTP 200, **0 filas** |
| `messages` por contenido `*QA realtime fixture*` | HTTP 200, **0 filas** |
| `profiles` por los 10 ids | 0 filas |
| `onboarding_completions` por los 10 ids | 0 filas |
| `onboarding_policy_receipts` por los 10 ids | 0 filas |
| `profile_photo_versions` por los 4 ids | 0 filas |
| `GET /auth/v1/admin/users/<id>` ×10 | **404** en los 10 |

```text
FIXTURE_MESSAGES_REMAINING = 0
FIXTURE_ACTORS_REMAINING   = 0
FIXTURE_PROFILES_REMAINING = 0
FIXTURE_RECEIPTS_REMAINING = 0
CLEANUP                    = PASS
```

## 3. Método de cleanup

- Borrado **por lista explícita de ids**, nunca por patrón ni por `TRUNCATE`.
- Orden: mensajes → onboarding completions → receipts → photo versions →
  profiles → usuarios de Auth.
- El filtro por contenido se usó **sólo para verificar** que no quedaran
  mensajes sintéticos; no se usó para borrar.
- No se ejecutó ningún cleanup genérico ni se tocó ninguna fila ajena a los
  fixtures.

## 4. Desviación declarada — número de mensajes sintéticos

El gate fija un máximo de **dos mensajes sintéticos** en la secuencia de
certificación. La corrida certificada (`rtqa-20261103-3592e8`) usó exactamente
dos.

Sin embargo, hubo intentos previos del harness mientras se corregía la
elegibilidad del actor y se diagnosticaba el rechazo INSERT vs UPDATE. **Tres
intentos insertaron dos mensajes cada uno: 6 mensajes sintéticos en total**
(2 de la corrida certificada + 4 de intentos previos). Todos:

- eran sintéticos, con contenido `QA realtime fixture <run_id> msgN`;
- estaban sólo en `principal`;
- se insertaron por el camino canónico con un actor sintético;
- fueron eliminados por id exacto.

Se declara como desviación de proceso, no como cambio de estado: el estado QA es
net-zero y lo verifican `CLEANUP_PROOF.json` y los snapshots.

## 5. Estado neto

```text
QA_CHANGED           = NO_NET_CHANGE
UNRELATED_DATA_CHANGED = NO
MESSAGES_TOTAL       = 500 (igual)
SNAPSHOT_IDS_IDENTICAL = true
```
