# V2_TEMPORARY_AVATAR_24H_ELIGIBILITY_FOUNDATION_R1

**Gate:** `V2_TEMPORARY_AVATAR_24H_ELIGIBILITY_FOUNDATION_R1`
**Agente:** AGENTE 3
**Modo:** `QA DESIGN + IMPLEMENTATION PREPARATION`
**Prioridad:** `P0_LAUNCH`
**Fecha:** 2026-10-31
**Mutación de Producción:** `FORBIDDEN` — no ejecutada.
**Deploy:** no ejecutado.

---

## 1. Resultado

El modelo de avatar temporal de 24 horas está definido y probado como **fundación local**. Cubre:

- reloj de **primer acceso real a V2**, no creación ni migración;
- un solo trial por cuenta, con `started_at` inmutable;
- participación pública durante 0–24 h;
- nuevo contacto privado bloqueado sin foto real;
- expirado: lectura sí, participación no;
- foto real restaura la elegibilidad;
- contenido histórico sin dueño aislado como `LEGACY_UNOWNED`;
- 50 variantes con default determinista y elección del usuario.

La evidencia es PostgreSQL 17.11 local. **QA live no fue mutado ni certificado.** El frontend canónico no fue modificado.

---

## 2. Artefactos

| Artefacto | Contenido |
|---|---|
| `V2_TEMPORARY_AVATAR_24H_QA_CANDIDATE_R1.sql` | Esquema, trigger, RLS, autoridades, RPCs, parche de lectura OPIN y guarda de privado. Candidato QA, no aplicado a QA |
| `V2_TEMPORARY_AVATAR_24H_LOCAL_HARNESS_R1.sql` | Réplica local del esquema QA relevante y fixtures |
| `V2_TEMPORARY_AVATAR_24H_LOCAL_TESTS_R1.sql` | 39 pruebas con reloj controlado por `chactivo.test_now` |
| `V2_TEMPORARY_AVATAR_24H_READONLY_VERIFIER_R1.sql` | Verificador de solo lectura; ausencia = SKIP/BLOCKED, no PASS |
| `V2_TEMPORARY_AVATAR_24H_FRONTEND_BACKEND_CONTRACT_R1.md` | Contrato exacto estados, DTOs, RPCs, reloj, enforcement y bloqueadores |
| `V2_TEMPORARY_AVATAR_24H_QA_TEST_MATRIX_R1.md` | Matriz de los 12 escenarios y cobertura adicional |

---

## 3. Modelo implementado

### 3.1 Datos

`public.profile_temporary_avatars`:

- `profile_id uuid` PK, FK a `profiles` con `on delete cascade`;
- `variant smallint check (1..50)`;
- `selected_at`, `started_at`, `expires_at`, `created_at`, `updated_at`;
- `expires_at = started_at + interval '24 hours'` obligatorio;
- RLS activa, **cero políticas de cliente**, `revoke` de `public`/`anon`/`authenticated`, sólo `service_role`;
- trigger que calcula la expiración y hace inmutables `started_at`/`expires_at`.

### 3.2 Autoridades

| Función | Regla |
|---|---|
| `is_eligible(uuid)` | Participación pública: perfil real, email confirmado, edad y política vigentes, y temporal activo **o** foto real + incorporación completa |
| `can_read_content(uuid)` | Lectura: perfil existente y no restringido; **no** depende de `is_eligible` |
| `can_initiate_private(uuid)` | `is_eligible` **y** foto real |
| `photo_requirement_state(uuid)` | `REAL_PHOTO`, `TEMPORARY_AVATAR_AVAILABLE`, `TEMPORARY_AVATAR_ACTIVE`, `TEMPORARY_AVATAR_EXPIRED`, `LEGACY_UNOWNED` |
| `session_state(uuid)` | `SIGNED_OUT`, `BLOCKED`, `BOOTSTRAP`, `ELIGIBLE`, `READ_ONLY` |
| `content_author_photo_state(uuid)` | `null` → `LEGACY_UNOWNED`; si hay perfil delega |
| `v2_touch_first_access()` | Idempotente; inicia el reloj una sola vez; no inicia con foto real ni con guest/restringido |
| `set_temporary_avatar(smallint)` | Cambia sólo variante; nunca mueve el reloj; rechaza con foto real |

`onboarding_get_state()` conserva todos sus campos y añade `sessionState`, `temporaryAvatar`, `canParticipate`, `canInitiatePrivate`. `stage` sigue en `photo` y `canComplete` sigue en `false` sin foto real: el temporal no completa la incorporación.

### 3.3 Enforcement

- Escritura pública: políticas RLS con `is_eligible(auth.uid())`.
- Lectura: política de OPIN recreada con `can_read_content(auth.uid())`; se encontró y corrigió la dependencia de `is_eligible` que habría dejado a un expirado sin lectura.
- Privado nuevo: trigger `BEFORE INSERT` en `private_requests` que exige foto real, independiente de `requests_send`.
- Cliente: sin `SELECT`/`INSERT`/`UPDATE`/`DELETE` sobre la tabla del reloj.

---

## 4. Evidencia ejecutada

**Entorno:** PostgreSQL 17.11 local, clúster desechable `:55433`, base `temp_avatar_test`.
**Resultado final:** `39 | 0` (39 PASS, 0 FAIL), reconsultado al cierre.
El candidato se aplicó dos veces sin error (idempotente).

Pruebas clave:

| Bloque | Qué probó | Resultado |
|---|---|---|
| T01 | Primer acceso nuevo inicia `12:00 → 12:00+24h`; variante determinista 1..50 | PASS |
| T02 | Cuenta creada en 2025 inicia reloj en 2026-10-31, no en creación | PASS |
| T03 | Una sola fila de trial | PASS |
| T04 | A 23 h 59 min: elegible, `TEMPORARY_AVATAR_ACTIVE`, quedan 60 s, `ELIGIBLE` | PASS |
| T05 | Chat público y OPIN público permitidos | PASS |
| T06 | Privado nuevo rechazado sin foto (`REAL_PHOTO_REQUIRED`); permitido con foto | PASS |
| T07 | Cambiar variante no mueve `started_at` | PASS |
| T08 | Llamadas repetidas de acceso no reinician | PASS |
| T09 | Foto real convierte a `REAL_PHOTO` y rechaza elegir temporal | PASS |
| T10 | Expirado: no elegible, `READ_ONLY`, lee OPIN, no escribe chat/OPIN, quedan 0 s | PASS |
| T11 | Foto real después de expirar restaura elegibilidad y privado | PASS |
| T12 | Trial inmutable: sin reset, sin update/delete de cliente, `started_at` protegido incluso para `service_role` | PASS |
| T13 | Variantes 1 y 50 aceptadas; 0 y 51 rechazadas | PASS |
| T14 | `LEGACY_UNOWNED` sin perfil y contenido intacto | PASS |
| T15 | Elección antes del primer acceso se conserva al iniciar | PASS |
| T16 | Migrado elige y el reloj empieza en acceso, no en creación | PASS |

**Verificador de solo lectura:** tabla/RLS/políticas/constraints/triggers/grants presentes; `is_eligible` contiene la autoridad temporal; `onboarding_get_state` contiene `temporaryAvatar`; **0 políticas SELECT dependientes de `is_eligible`**; guarda de privado presente; invariantes del reloj sin violaciones; `anon`/`authenticated` sin acceso a la tabla.

---

## 5. QA live: estado real

| Comprobación | Resultado |
|---|---|
| `profiles` | 200 |
| `profile_photo_versions` | 200 |
| `onboarding_completions` | 200 |
| `profile_temporary_avatars` | **404 (no existe)** |
| `is_eligible(null)` | `false` |
| Mutación QA | **NINGUNA** |
| Certificación QA | **NO** |

QA no tiene canal SQL/DDL. La fundación no puede aplicarse ni certificarse allí sin una gate de ejecución separada.

---

## 6. Bloqueadores y riesgos

| ID | Bloqueador | Impacto |
|---|---|---|
| TB-01 | Tabla ausente en QA; sin canal SQL/DDL | **BLOQUEA certificación QA** |
| TB-02 | `AuthSession.status` no modela `read_only`; `EligibilityGate` sólo admite `eligible`/`bootstrap` | **BLOQUEA lectura de expirados en frontend** |
| TB-03 | `opin_posts_select_active` live usa `is_eligible` | **BLOQUEA lectura OPIN de expirados** hasta aplicar el patch |
| TB-04 | Contrato canónico `2.0.0-design.2` no modela avatar temporal | **BLOQUEA integración tipada**; requiere versión aditiva de engineering |
| TB-05 | `is_eligible`/`onboarding_get_state` live no reemplazados | PENDIENTE de ejecución QA |
| TB-06 | Trigger de privado no aplicado a `private_requests` live | PENDIENTE de ejecución QA |
| TB-07 | Sin componente/assets de las 50 variantes | PENDIENTE de implementación visual |
| TB-08 | Importador Firebase podría escribir `started_at` | **RIESGO**; el contrato lo prohíbe y el verificador lo detecta, pero no se probó el importador |
| TB-09 | Concurrencia de dos primeras visitas simultáneas | No probada; mitigada por `insert ... on conflict`, no certificada |
| TB-10 | Reacciones/comentarios reales | No existen en el arnés con la forma live; no ejecutado |

Ninguno se resuelve tocando Producción en esta gate.

---

## 7. Alcance explícito

| Afirmación | Valor |
|---|---|
| Evidencia local PostgreSQL 17.11 | Sí, 39/39 |
| QA live certificado | **NO** |
| Frontend modificado | **NO** |
| Contrato canónico modificado | **NO** |
| Producción modificada | **NO** |
| Firebase modificado | **NO** |
| Deploy | **NO** |
| Usuarios reales importados | **NO** |
| Hashes/secretos/emails en este informe | **NO** |

El veredicto `_READY` se refiere a la **fundación** (modelo, contrato y evidencia local), no a un runtime QA certificado ni a un frontend integrado.

---

## 8. Salida requerida

```text
TEMPORARY_AVATAR_MODEL_READY: YES
FIRST_ACCESS_CLOCK_READY: YES
ONE_TRIAL_PER_ACCOUNT: PASS
TEMP_AVATAR_PUBLIC_PARTICIPATION_0_24H: PASS
TEMP_AVATAR_PRIVATE_NEW_CONTACT_BLOCKED: PASS
EXPIRED_CAN_READ: PASS
EXPIRED_CAN_PARTICIPATE: NO
REAL_PHOTO_RESTORES_ELIGIBILITY: PASS
LEGACY_UNOWNED_UNCHANGED: PASS
QA_CHANGED: NO
PRODUCTION_CHANGED: NO
DEPLOY: NO
VERDICT: V2_TEMPORARY_AVATAR_24H_ELIGIBILITY_FOUNDATION_R1_READY
```

---

## 9. Stop

Evidencia entregada. **STOP. No tocar Production.**

No se aplicó el candidato a QA. No se modificó el frontend. No se desplegó. La siguiente gate debe ser una ejecución QA separada, con canal SQL aprobado o ejecución manual del owner, y debe incluir el patch de lectura OPIN y la certificación del trigger de privado.
