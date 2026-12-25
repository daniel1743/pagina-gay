# V2_MVP_PRINCIPAL_PRODUCTION_PREFLIGHT_R1

```
gate:              V2_MVP_PRINCIPAL_PRODUCTION_PREFLIGHT_R1
rol:               MORADO / AGENTE 2
fecha:             2026-11-02
QA autoridad:      lbabocnkvdxjuddbaarn
Production:        uvggszuvxdrdbaaedqyr
modo:              READ_ONLY (Production y QA)
veredicto:         PARTIAL / NAMED_PRODUCTION_DEPENDENCIES
```

## Resultado en una frase

Production **tiene** las tablas `rooms` y `messages`, la fila `principal` y las
relaciones básicas, pero **no soporta todavía el contrato certificado de
Principal**: falta `rooms.is_public`, faltan columnas de procedencia en
`messages`, la tabla `messages` conserva una columna legacy `username` marcada
como obligatoria, y no existe ningún sustrato de elegibilidad (`is_eligible`,
onboarding, `product_rules`, `person_card`, foto). La preflight queda
**PARTIAL / NAMED_PRODUCTION_DEPENDENCIES**, no `READY`.

## Autorización respetada

```
QA_READ                = YES
PRODUCTION_READ_ONLY   = YES
QA_MUTATION            = NO
PRODUCTION_MUTATION    = NO
SQL_DDL                = NO
SQL_DML                = NO
DEPLOY                 = NO
PUSH                   = NO
SQL_EXECUTED           = NO
```

## Método y límite honesto

Las mediciones se hicieron con `GET` exclusivamente, contra PostgREST:

- `service_role` únicamente para leer OpenAPI, esquema expuesto, filas de
  catálogo (`rooms`, `product_rules`) y conteos;
- `anon` únicamente para observar el comportamiento de RLS/grants;
- **no** se ejecutó SQL, no se insertó, actualizó ni borró ninguna fila, no se
  creó ningún usuario ni se abrió sesión.

**Límite:** Production no ofrece canal SQL en este entorno. `pg_policies`,
`pg_proc`, los grants reales, los índices y las constraints **no se pueden leer
en vivo**. Lo que se afirma sobre ellos sale de los artefactos de migración del
repositorio y va marcado como `ARTIFACT_BACKED / CATALOG_UNVERIFIED`. La
preflight no convierte esa inferencia en una certificación: el verificador
futuro debe capturar el catálogo real antes de aplicar nada.

## Evidencia

- `recon.json` — OpenAPI, columnas, RPC, filas de `rooms`, conteos y probes
  anon de ambos proyectos.
- `recon-rooms.json` — medición dirigida de salas, `principal`, conteos de
  mensajes/perfiles y embeds de FK.
- `ROOMS_RECON.md`, `MESSAGES_RECON.md`, `RLS_GRANTS_RECON.md`,
  `DEPENDENCY_MATRIX.md`.
- `QA_PRODUCTION_DIFF.md`, `PROMOTION_SEQUENCE_CANDIDATE.md`,
  `PRODUCTION_VERIFIER_PLAN.md`.
- `STATUS.json`, `SHA256SUMS.txt`.

## Banderas

```
QA_PRINCIPAL_CERTIFIED        = YES (no reabierto)
PRODUCTION_READ_ONLY          = YES
PRODUCTION_CHANGED            = NO
QA_CHANGED                    = NO
SQL_EXECUTED                  = NO
DEPLOY                        = NO
PUSH                          = NO
NORMS_APPLIED                 = NO
NORMS_STATUS                  = SEPARATE_PENDING_OWNER_DECISION
PROFILE_GATE_REOPENED         = NO
```

## Veredicto

```
PRINCIPAL_PRODUCTION_PREFLIGHT_READY  = NO
FINAL_VERDICT                         = PARTIAL / NAMED_PRODUCTION_DEPENDENCIES
```

`NEXT_EXACT_ACTION`: el owner aprueba este paquete y autoriza la creación (no la
aplicación) de las migraciones canónicas limpias enumeradas en
`PROMOTION_SEQUENCE_CANDIDATE.md`, empezando por la captura read-only del
catálogo real de `pg_policies`/grants de Production.
