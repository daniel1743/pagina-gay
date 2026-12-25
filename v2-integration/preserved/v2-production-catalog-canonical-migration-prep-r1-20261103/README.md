# V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1

**Fecha:** 2026-11-03
**Proyecto Production:** `uvggszuvxdrdbaaedqyr`
**Proyecto QA de referencia:** `lbabocnkvdxjuddbaarn`
**Estado:** preparación terminada; **nada aplicado**.

## 1. Resultado en una línea

El catálogo read-only está listo para que el owner lo pegue, pero **no se
ejecutó** en este entorno porque no hay canal SQL a Production. Las cuatro
migraciones canónicas están preparadas con verifier y rollback independientes.
La promoción sigue bloqueada por la captura de catálogo.

```text
CATALOG_CAPTURE          = PREPARED_NOT_EXECUTED
POLICIES_CAPTURED        = NO
GRANTS_CAPTURED          = NO
RLS_MIGRATIONS_STATUS    = BLOCKED_BY_CATALOG_CAPTURE
PRODUCTION_CHANGED       = NO
MIGRATIONS_APPLIED       = NO
QA_CHANGED               = NO
DEPLOY                   = NO
PUSH                     = NO
FINAL_VERDICT            = PARTIAL / CATALOG_CAPTURE_REQUIRED
```

## 2. Qué contiene este paquete

| Archivo | Función |
|---|---|
| `PRODUCTION_CATALOG_READONLY.sql` | Captura única de solo lectura: tablas, RLS, columnas, policies, grants, funciones, constraints, índices, triggers y conteos |
| `CATALOG_EXPECTED_OUTPUT.md` | Qué debe devolver cada sección y cómo interpretar discrepancias |
| `M01_ROOMS_IS_PUBLIC_CANDIDATE.sql` | Añade `rooms.is_public`; sólo `principal` pública; las 9 legacy quedan no públicas |
| `M01_VERIFIER.sql` | Verificación SELECT posterior a M01 |
| `M01_ROLLBACK.sql` | Rollback independiente con snapshot de valores; sin borrar tablas |
| `M02_MESSAGES_COMPAT_CANDIDATE.sql` | Añade `legacy_source`/`historical_author`; conserva `username` y lo puebla con trigger |
| `M02_VERIFIER.sql` | Verificación SELECT posterior a M02 |
| `M02_ROLLBACK.sql` | Quita sólo trigger/función/columnas nuevas; no toca `username` |
| `M03_PROFILES_EMAIL_CANDIDATE.sql` | Añade `profiles.email text` nullable, con guardas de exposición |
| `M03_VERIFIER.sql` | Verificación SELECT posterior a M03 |
| `M03_ROLLBACK.sql` | Sólo elimina la columna si no contiene emails |
| `M04_PROFILES_ACCESS_RESTRICTED_CANDIDATE.sql` | Añade `access_restricted boolean not null default false` |
| `M04_VERIFIER.sql` | Verificación SELECT posterior a M04 |
| `M04_ROLLBACK.sql` | Sólo elimina la columna si ningún perfil está restringido |
| `EXISTING_DEPENDENCY_REFERENCE.md` | Rutas exactas de los sustratos ya existentes; no se duplican |
| `PRODUCTION_ORDER.md` | Orden futuro, reconciliación con el ledger y condiciones de STOP |
| `SHA256SUMS.txt` | Integridad del paquete |

## 3. Lo que el owner debe hacer ahora

**Una sola pasta, sólo lectura.** En el SQL Editor de Production
(`uvggszuvxdrdbaaedqyr`):

1. Abrir `PRODUCTION_CATALOG_READONLY.sql`.
2. Pegar el archivo completo y ejecutarlo.
3. Guardar la salida completa como evidencia (`catalog-output-YYYYMMDD.txt`).
4. Contrastarla con `CATALOG_EXPECTED_OUTPUT.md`.

No se debe ejecutar M01-M04 todavía. No se debe ejecutar ningún `ALTER`,
`CREATE`, `DROP`, `GRANT`, `REVOKE`, `INSERT`, `UPDATE`, `DELETE`, `DO` ni
`CALL` en esta captura. El archivo de catálogo no contiene esas operaciones.

Si el SQL Editor no está disponible o el owner no autoriza la pasta, el estado
sigue siendo `PREPARED_NOT_EXECUTED`. **No se busca bypass, no se inventan
policies ni grants.**

## 4. Decisiones de las migraciones

### M01 — `rooms.is_public`

- `ADD COLUMN IF NOT EXISTS is_public boolean`.
- Los valores preexistentes nulos pasan a `false`.
- `DEFAULT false` y `NOT NULL` después del backfill.
- Se verifica que exista **exactamente una** fila `id='principal'` y que esté
  activa antes de ponerla pública.
- Todas las demás salas se fuerzan a `false`. **No se convierten las 10 salas
  actuales en públicas**; se conservan las 10 y las 9 legacy quedan activas pero
  fuera del contrato V2.
- No se borra ni se desactiva ninguna sala.

### M02 — compatibilidad de `messages`

- Sólo se añaden las columnas demostradas ausentes:
  `legacy_source text` y `historical_author jsonb`.
- No se añaden `legacy_message_id`, `import_batch` ni `imported_at`; no están
  demostradas como necesarias para el contrato Principal.
- `messages.username` **se conserva**. La clasificación elegida es
  `KEEP_AND_POPULATE`: un trigger `BEFORE INSERT` rellena `username` desde
  `profiles.username` cuando el llamador V2 lo omite. V1 puede seguir enviándolo.
- No se hace backfill de mensajes. `messages` tiene 0 filas en el baseline.
- No se crean FK/trigger de reply en esta unidad: el catálogo debe confirmar su
  estado real primero.

### M03 — `profiles.email`

- `ALTER TABLE ... ADD COLUMN IF NOT EXISTS email text`.
- Sin backfill desde `auth.users`.
- La migración aborta si `anon` puede leer la columna, si `authenticated` puede
  leerla o si `authenticated` puede escribirla.
- Prerrequisito: aplicar antes
  `PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql`, porque un `SELECT`/`UPDATE` de
  tabla haría que la columna nueva heredara esa exposición.

### M04 — `profiles.access_restricted`

- `ALTER TABLE ... ADD COLUMN IF NOT EXISTS access_restricted boolean`.
- Backfill de nulos a `false`, luego `DEFAULT false` y `NOT NULL`.
- Ningún perfil existente pasa a `true`.
- Mismas guardas de exposición que M03 y mismo prerrequisito de privilegios.
- ART05 sigue siendo la unidad completa de onboarding; M04 sólo extrae esta
  columna para poder promoverla y revertirla de forma independiente.

## 5. Dependencias que no se duplican

Se referencian desde sus paquetes originales, con sus propios verifier y
rollback:

- `product_rules` / `app_get_rules`: `preserved/p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql`.
- `reports.target_*` / `safety_report`: `preserved/p0-canonical-backend-sql-r1/V2_P0_ART02_SAFETY_R1.sql` y `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql`.
- Onboarding / `is_eligible`: `preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql`.
- Photo core: `preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql`.
- `person_card` / privacidad: `preserved/p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql`.
- Privilegios de `profiles`: `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql`.
- Trigger de alta: `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql`.

Detalle y relación con M03/M04: `EXISTING_DEPENDENCY_REFERENCE.md`.

## 6. Seguridad y límites

- **Production sólo lectura en este gate.** No se creó ni modificó ningún
  usuario, sala, mensaje, perfil, policy, grant, tabla o función.
- No se ejecutó SQL en Production: no hay canal SQL en este entorno.
- No se usaron fixtures QA como datos de Production.
- No se reabrió Profile/People/Safety ni Principal QA.
- Norms sigue `BLOCKED_OWNER_DECISION = NORMS_VERSION_APPROVAL`; no se aplica,
  no se inventa versión y no se asume que Policy = Norms.
- No hay `DROP TABLE` en ningún candidato ni rollback.
- Los rollbacks que encontrarían datos reales se detienen en vez de destruirlos.
- No se hizo deploy ni push.

## 7. Validación local (no es evidencia de Production)

Los cuatro candidatos, sus cuatro verifiers, sus cuatro rollbacks y el catálogo
read-only se ejecutaron contra un clúster PostgreSQL 17 desechable, con un
esquema mínimo de `rooms`, `messages`, `profiles` y `reports`. Resultado:

```text
M01_CANDIDATE_LOCAL      = PASS
M01_VERIFIER_LOCAL       = PASS
M02_CANDIDATE_LOCAL      = PASS
M02_VERIFIER_LOCAL       = PASS
M02_USERNAME_TRIGGER     = PASS (insert sin username -> username desde profiles)
M03_CANDIDATE_LOCAL      = PASS
M03_VERIFIER_LOCAL       = PASS
M04_CANDIDATE_LOCAL      = PASS
M04_VERIFIER_LOCAL       = PASS
M01_M04_ROLLBACK_LOCAL   = PASS
CATALOG_SQL_LOCAL_SYNTAX = PASS
```

Este clúster no era QA ni Production, no contenía datos reales y fue eliminado.
No sustituye la captura de catálogo de Production ni demuestra que las policies
reales sean compatibles.

## 8. Criterio de salida

Este paquete puede considerarse `PRODUCTION_CANONICAL_MIGRATION_PACKAGE_READY`
sólo cuando:

```text
PRODUCTION_CATALOG_EXECUTED = YES
POLICIES_CAPTURED           = YES
GRANTS_CAPTURED             = YES
CATALOG_CONFLICTS           = 0
M01_VERIFIER                = PASS (después de aplicar M01, en ventana aparte)
M02_VERIFIER                = PASS (después de aplicar M02, en ventana aparte)
M03_VERIFIER                = PASS (después de C1 + M03)
M04_VERIFIER                = PASS (después de C1 + M04)
RLS_MIGRATIONS_STATUS       = READY_FOR_REVIEW
```

Hoy no se cumple la primera condición. Por eso el veredicto es
`PARTIAL / CATALOG_CAPTURE_REQUIRED`, no un "ready" simulado.

## 9. Próxima acción exacta

El owner pega `PRODUCTION_CATALOG_READONLY.sql` en Production, guarda la salida
y la devuelve. Con esa evidencia se reconcilian policies/grants y recién
entonces se decide si M01-M04 y las dependencias pueden entrar en una ventana
de promoción autorizada. **STOP aquí.**
