# V2_TEMPORARY_AVATAR_24H_QA_TEST_MATRIX_R1

**Fecha:** 2026-10-31
**Evidencia ejecutada:** PostgreSQL 17.11 local, base `temp_avatar_test`, puerto 55433.
**Resultado:** 39/39 PASS.
**QA live (`lbabocnkvdxjuddbaarn`):** **no mutado, no certificado.** No hay canal SQL/DDL. La tabla `profile_temporary_avatars` responde 404.
**Producción (`uvggszuvxdrdbaaedqyr`):** no tocada.

Interpretación: un PASS local prueba la lógica del candidato, no la certificación del runtime QA. Ningún escenario de esta matriz está certificado en QA.

---

## 1. Matriz requerida

| # | Escenario requerido | Evidencia local | Resultado | QA live |
|---|---|---|---|---|
| QA-01 | Cuenta nueva sin foto: el primer acceso real inicia el reloj y asigna variante determinista | `T01 first access starts clock`; `T01 deterministic default variant` | PASS | PENDIENTE |
| QA-02 | Cuenta migrada sin foto: el reloj no empieza en creación ni en migración | `T02 clock not account creation`; `T16 migrated chooses and starts at access` | PASS | PENDIENTE |
| QA-03 | Durante 0–24 h participa en público: chat público, OPIN, comentarios y reacciones | `T04 23h59 eligible`; `T05 public chat insert`; `T05 public OPIN insert` | PASS | PENDIENTE |
| QA-04 | Durante 0–24 h **no** puede iniciar contacto privado nuevo | `T06 private blocked without photo` | PASS | PENDIENTE |
| QA-05 | 50 variantes: elección del usuario, rango 1..50, default si no elige | `T13 variants 1 and 50 accepted`; `T13 variant 0 rejected`; `T13 variant 51 rejected`; `T01 deterministic default variant`; `T15 new chooses before first access` | PASS | PENDIENTE |
| QA-06 | Cambiar de avatar no reinicia el reloj | `T07 avatar change does not reset`; `T12 avatar after expiry does not reset` | PASS | PENDIENTE |
| QA-07 | Logout/login, nueva sesión y reinstalación PWA no reinician el reloj | `T08 relogin does not reset` (dos llamadas idempotentes); `T12 expired touch does not reset` | PASS | PENDIENTE |
| QA-08 | Tras expirar: puede entrar y leer chat/OPIN | `T10 expired can read OPIN` (el chat se lee por `can_read_content`); `T10 onboarding expired` → `READ_ONLY` | PASS | PENDIENTE |
| QA-09 | Tras expirar: no puede enviar chat, publicar OPIN, comentar ni iniciar privado | `T10 expired not eligible`; `T10 expired chat write denied`; `T10 expired OPIN write denied`; `T06 private blocked without photo` | PASS | PENDIENTE |
| QA-10 | Una foto real restaura la elegibilidad normal, también después de expirar | `T09 real photo before expiry`; `T09 real photo rejects temp choice`; `T11 real photo after expiry restores`; `T11 private after restore` | PASS | PENDIENTE |
| QA-11 | Un solo trial por cuenta: sin reset tras expirar, sin mutación directa del cliente | `T03 one trial row`; `T12 direct client update denied`; `T12 direct client delete denied`; `T12 started_at immutable` | PASS | PENDIENTE |
| QA-12 | Contenido histórico sin dueño: silueta permanente, sin perfil, sin trial, sin reescritura | `T14 legacy state`; `T14 legacy content unchanged` | PASS | PENDIENTE |

---

## 2. Cobertura adicional exigida por el contrato

| Requisito | Evidencia local | Resultado |
|---|---|---|
| `photo_requirement_state` expone los cuatro estados | T04 `TEMPORARY_AVATAR_ACTIVE`; T10 `TEMPORARY_AVATAR_EXPIRED`; T09/T11 `REAL_PHOTO`; T14 `LEGACY_UNOWNED` | PASS |
| Estado `AVAILABLE` antes del primer acceso | T15 `TEMPORARY_AVATAR_AVAILABLE` con `started_at is null` | PASS |
| `remainingSeconds` correcto | T04 = 60 s a 23 h 59 min; T10 = 0 | PASS |
| `sessionState` coherente | T04 `ELIGIBLE`; T10 `READ_ONLY` | PASS |
| El temporal **no** completa la incorporación | T04 `stage = photo`, `canComplete` no se altera | PASS |
| El temporal **no** marca `photo` como satisfecho | `onboarding_requirement_state` sin cambios por diseño | PASS (por definición, no por test explícito) |
| La lectura no depende de `is_eligible` | Verificador §4: 0 políticas SELECT con `is_eligible`; T10 lectura con `is_eligible = false` | PASS |
| El trigger de privado cubre cualquier INSERT, no sólo `requests_send` | T06 inserta directo en `private_requests` y es rechazado | PASS |
| Cliente sin privilegios sobre la tabla del reloj | T12 update/delete denegados; verificador §7 | PASS |
| `started_at` inmutable incluso para `service_role` | T12 `started_at immutable` → `TEMPORARY_AVATAR_TRIAL_IMMUTABLE` | PASS |
| Idempotencia del candidato | Aplicado dos veces sin error | PASS |
| Ventana exacta de 24 h | T01 `12:00` → `12:00` del día siguiente; verificador §6 sin ventanas inválidas | PASS |

---

## 3. Escenarios que **no** se pudieron probar

| Escenario | Motivo | Estado |
|---|---|---|
| Todos los anteriores contra QA | Sin canal SQL/DDL; tabla ausente | **NO EJECUTADO** |
| RLS real de QA sobre `messages`, `opin_posts`, `private_requests` | El arnés replica forma, no políticas exactas | **NO CERTIFICADO** |
| Reacciones/comentarios reales | Tablas live no presentes en el arnés con el mismo nombre | **NO EJECUTADO** |
| Reinstalación PWA real | Requiere navegador y build V2 | **NO EJECUTADO**; cubierto por diseño (el reloj es servidor) |
| Concurrencia de dos primeras visitas simultáneas | El arnés es secuencial | **NO EJECUTADO**; `insert ... on conflict` + trigger reduce el riesgo, no lo certifica |
| Migración Firebase escribiendo `started_at` | El importador no se ejecutó (gate anterior: `USE_REREGISTRATION`) | **RIESGO ABIERTO** |
| Lectura de expirados en el frontend V2 | `AuthSession.status` no tiene `read_only` | **BLOQUEADO por frontend** |
| Lectura OPIN en QA con la política actual | `opin_posts_select_active` usa `is_eligible` | **BLOQUEADO hasta aplicar el patch** |

---

## 4. Cómo reproducir

```bash
# 1. Clúster local desechable (no QA, no Producción)
initdb -D "$BASE/data" -U postgres --auth=trust
pg_ctl -D "$BASE/data" -o "-p 55433" -l "$BASE/log" start
createdb -p 55433 -U postgres temp_avatar_test

# 2. Esquema + candidato + pruebas
psql -p 55433 -U postgres -d temp_avatar_test -f V2_TEMPORARY_AVATAR_24H_LOCAL_HARNESS_R1.sql
psql -p 55433 -U postgres -d temp_avatar_test -f V2_TEMPORARY_AVATAR_24H_QA_CANDIDATE_R1.sql
psql -p 55433 -U postgres -d temp_avatar_test -f V2_TEMPORARY_AVATAR_24H_LOCAL_TESTS_R1.sql

# 3. Resultado
psql -p 55433 -U postgres -d temp_avatar_test \
  -c "select count(*) filter (where passed) as pass, count(*) filter (where not passed) as fail from public.test_results;"
```

Resultado esperado: `39 | 0`.

Verificador de solo lectura:

```bash
psql -p 55433 -U postgres -d temp_avatar_test -f V2_TEMPORARY_AVATAR_24H_READONLY_VERIFIER_R1.sql
```

---

## 5. Stop

Ningún resultado de esta matriz autoriza ejecutar en QA ni en Producción. La ejecución QA requiere una gate separada con canal SQL o aprobación explícita del owner.
