# PHOTO PRODUCTION LEDGER DELTA

```
fuente: preserved/ (STATUS, README, recons) — leído, no ejecutado
clases: RESOLVED_BY_LATER_GATE | FALSE_POSITIVE | STILL_OPEN |
        HOST_DEPENDENT | PRODUCTION_WINDOW_PENDING | V2_1_DEFERRED
```

## 1. Delta

| # | Hallazgo histórico (origen) | Estado actual | Clase | Owner | Acción / cierre |
|---:|---|---|---|---|---|
| 1 | `CLIENT_UPLOAD_RLS_ABSENT_IN_QA` (BLOCK_GRANT gate) | Cerrado: el harness enviaba `x-upsert:true`; el insert real (sin upsert) da 200; policy canónica `profile_original_owner_insert` presente y funcionando | **FALSE_POSITIVE** | SCOTTX | Ninguna. **No crear policy nueva.** Conservar el bloque canónico `d1ce2d6b…` |
| 2 | `BLOCK_INVALIDATION_CERTIFIED = NO` (P1 package) | Superado por `PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED` (20/20, 2026-11-03) | **RESOLVED_BY_LATER_GATE** | QA | Ninguna re-certificación |
| 3 | "Photo retirement/expiry cleanup remains active and not yet certified" (master ledger) | Superado por `PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFIED` (41/41) | **RESOLVED_BY_LATER_GATE** | SCOTTX | Ninguna |
| 4 | Dos errores de tipos preexistentes en `tools/photo-worker/worker.ts` | Superado por `PHOTO_WORKER_TYPE_SAFETY_CANONICAL_CERTIFIED` (0 errores worker/app; 85/85 tests) | **RESOLVED_BY_LATER_GATE** | SCOTTX | Mantener los cambios sin commit hasta que el dueño decida |
| 5 | Candidatos superseded de 20261102 (`PHOTO_CORE_PRODUCTION_CANDIDATE.sql` 82b3c036…, `WORKER_PRODUCTION_PATCH.diff`) | Sustituidos por P1 (6542b7aa…) y su patch (212de2d6…) | **RESOLVED_BY_LATER_GATE** (superseded) | SCOTTX | **No ejecutar** los históricos |
| 6 | `PHOTO_CORE_NOT_APPLIED_IN_PRODUCTION` | Production: 0/4 P1 tables, 0/19 RPCs foto, 0/2 buckets | **PRODUCTION_WINDOW_PENDING** | SCOTTX / OWNER | P1A en ventana autorizada |
| 7 | `WORKER_PATCH_NOT_APPLIED` | Candidato listo (`git apply --check` PASS); no aplicado | **PRODUCTION_WINDOW_PENDING** | SCOTTX / OWNER | P1D en el release autorizado |
| 8 | `AUTHORIZED_WINDOW_NOT_OPEN` | `OWNER_APPROVED=NO`, `WINDOW_OPEN=NO` | **PRODUCTION_WINDOW_PENDING** | OWNER | Decisión del dueño |
| 9 | "Production catalog capture is pending" | Última captura es de 2026-11-03T13:40:28Z (previa) | **PRODUCTION_WINDOW_PENDING** | OWNER / SCOTTX | Recapturar al abrir la ventana (paso 1) |
| 10 | P1 validado sólo contra mock local; `productionEvidence = NOT_RUN` | Correcto: no hay evidencia de Production | **PRODUCTION_WINDOW_PENDING** | SCOTTX / OWNER | Verifier P1C en ventana |
| 11 | `P2_AUTH_SUBSTRATE_MISSING` — `is_eligible`, `person_card`, `product_rules`, `profile_privacy`, `presence_leases`, `onboarding_*`, columnas P2 de `profiles` | Sigue ausente en Production | **STILL_OPEN** | MORADO | P2 antes de presentar a terceros (paso 15) |
| 12 | `NORMS_BLOCKED_OWNER_DECISION` (`NORMS_RECORDABLE=NO`) | Sigue bloqueado | **STILL_OPEN** | OWNER / MORADO | Decisión de Normas; afecta a elegibilidad/onboarding, no a upload/procesado |
| 13 | Policy/grants de `storage.objects` y RLS de tablas foto: **UNREADABLE** (sin canal SQL) | Sigue sin canal SQL en este entorno | **STILL_OPEN** | MORADO | Verifier read-only cuando haya canal autorizado |
| 14 | No existe expiración de versión de foto ni purga automática | Confirmado por contrato y por QA | **STILL_OPEN** | OWNER / OPS | Clasificado POSTLAUNCH / OPERATIONS DEBT; no bloquea V2.0 |
| 15 | Expiración de grant perezosa; estado `expired` sin writer | Confirmado | **STILL_OPEN** | OPS | Deuda operativa; la autorización perezosa es la fuente de verdad |
| 16 | Borrado de Storage con visibilidad eventual (~37 s) | Confirmado en QA | **STILL_OPEN** | OPS | Limitación documentada; ningún path de usuario obtiene bytes tras el retiro |
| 17 | URL firmada pre-existente válida ≤ 30 s | Confirmado y nombrado en dos gates | **STILL_OPEN** | OPS | Limitación de Storage; no revocable; Reveal V2.1 |
| 18 | Reveal / original-photo request domain (`photo_authorize_original`, `photo_*_reveal`) | No incluido en el corte V2.0 | **V2_1_DEFERRED** | MORADO / OWNER | No prometer Reveal; `V2.1 / DEFERRED` |
| 19 | Frontend de Reveal | No incluido | **V2_1_DEFERRED** | MORADO | `V2.1 / DEFERRED` |
| 20 | Build cliente contiene texto de evidencia QA (no explotable) | Sigue presente; `realSecretLeak = 0` | **STILL_OPEN** | OWNER | Regenerar build desde árbol limpio (recomendado, no bloqueante P1) |
| 21 | `HOST_NOT_ASSIGNED` | `HOST_ASSIGNED=NO`, `HOST_CONTACTED=NO` | **HOST_DEPENDENT** | OWNER | Asignar host Linux y ventana operativa |
| 22 | Worker no instalado / no arrancado / salud no medida | n/a | **HOST_DEPENDENT** | OWNER | Provisionar y medir 7 señales |
| 23 | `RLS_GRANTS_UNREADABLE_NO_SQL_CHANNEL` (bloqueante del substrate preflight) | Igual que #13; en Production es `NOT_APPLICABLE_ABSENT` (0 tablas) | **STILL_OPEN** | MORADO | Verifier en ventana |

## 2. Resumen por clase

| Clase | Nº | Lectura |
|---|---:|---|
| `RESOLVED_BY_LATER_GATE` | 4 | Nada que rehacer; no reabrir |
| `FALSE_POSITIVE` | 1 | El hallazgo era del harness, no del producto |
| `STILL_OPEN` | 9 | P2/MORADO (3), ops/limitaciones (5), build (1) |
| `HOST_DEPENDENT` | 2 | Dependen de que el dueño asigne host |
| `PRODUCTION_WINDOW_PENDING` | 5 | Se cierran en la ventana autorizada |
| `V2_1_DEFERRED` | 2 | Nunca se prometen en V2.0 |

Total: 23 filas. Varias filas describen el mismo fenómeno desde gates distintos
(p. ej. #13 y #23); no es una lista de bloqueantes independientes.

## 3. Bloqueantes V2.0 reales (Photo)

Sólo estos impiden el corte, y **ninguno es un defecto de código**:

```
B1  PRODUCTION_AUTHORIZATION_ABSENT        (OWNER)
B2  PRODUCTION_WINDOW_NOT_OPEN             (OWNER)
B3  PHOTO_P1_NOT_APPLIED                   (0 tablas / 0 RPC / 0 buckets)
B4  WORKER_PATCH_NOT_APPLIED               (P1D)
B5  HOST_NOT_ASSIGNED                      (OWNER)
B6  P2_IS_ELIGIBLE_ABSENT                  (MORADO; bloquea presentación a terceros)
```

`B6` no bloquea upload/procesado ni el retiro; bloquea el paso 15 y la
presentación de blur a terceros (fail-closed `403 ONBOARDING_REQUIRED`).

## 4. Lo que NO es deuda ni bloqueante

- La policy de cliente: existe, es canónica y no se toca.
- La invalidación por bloqueo: certificada.
- El retiro/reemplazo: certificado.
- La idempotencia del sweep: certificada.
- Los candidatos superseded: archivados, no ejecutables.
