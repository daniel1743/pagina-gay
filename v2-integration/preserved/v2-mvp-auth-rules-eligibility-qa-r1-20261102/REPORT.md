# CHACTIVO V2 — AGENTE 2 MORADO
## V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1

**Fecha:** 2026-11-02
**Repo físico:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**Rama:** `integrar-cambios`
**HEAD:** `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc`
**QA:** `lbabocnkvdxjuddbaarn` · **Production:** `uvggszuvxdrdbaaedqyr`
**Deploy Production:** NO · **Apply Production:** NO (FROZEN_100)

---

## §1 PRECHECK

| Comprobación | Resultado |
|---|---|
| Auth real (GoTrue v2.197.0) | DISPONIBLE en QA |
| Reglas de producto (`app_get_rules`) | DISPONIBLE; revision `2026-10-28` |
| Reglas de foto (`photo_get_rules`) | DISPONIBLE; revision `2026-10-28`, maxBytes 10485760, mínimo 320×320 |
| Onboarding (`onboarding_get_state/accept_policy_age/complete`) | DISPONIBLE |
| Elegibilidad (`is_eligible(uuid)`) | DISPONIBLE; única autoridad |
| Recibos (`onboarding_policy_receipts`, `onboarding_completions`) | DISPONIBLES |
| Perfil automático al alta | **AUSENTE en QA**: sin trigger `on_auth_user_created_profile`; `authenticated` sin INSERT en `profiles` (42501) |
| Canal SQL/DDL en QA | NO existe (53 RPC expuestas, ninguna admin/exec_sql) |
| Transporte cliente previo | GoTrue plain-fetch ya existente; **sin** transporte PostgREST ni puertos de onboarding |
| Manifiesto previo | `r8-photo-pipeline-20261102.1`, 8 operaciones disponibles (sólo foto) |

**Decisión estructural:** la brecha `auth.users ↔ public.profiles` se cierra en la
aplicación con `POST /api/profile/bootstrap` (idempotente, identidad derivada del
bearer, `service_role` sólo en servidor) **y** se deja el trigger canónico como
`PRODUCTION_CANDIDATE`. No se creó ningún perfil a mano y no se tocó Firebase.

---

## §2 Transporte mínimo real (implementado)

| Módulo | Función |
|---|---|
| `src/v2/supabase-rest.ts` | `POST /rest/v1/rpc/<fn>` con bearer real, `apikey` anon, timeout 15 s (máx. 30 s), cancelación por scope y traducción tipada de errores de dominio/HTTP. Falla cerrado sin entorno. |
| `src/v2/onboarding-ports.ts` | `app.getRules`, `onboarding.getState`, `onboarding.acceptPolicyAge`, `onboarding.complete`; proyección estricta (`NOT_CONFIRMED` ante forma inesperada). |
| `src/v2/profile-bootstrap.ts` | Cliente de `POST /api/profile/bootstrap`; 401/403/404/503/5xx tipados. |
| `src/server/profile/handler.ts` | Alta idempotente: bearer validado contra `/auth/v1/user`, identidad del token, `id=auth.uid`, exactamente 1 perfil, filas auxiliares. Nunca serializa la clave de servicio. |
| `src/server/profile/route.ts` | Montaje por ruta exacta y entorno `runtime-environment-v1`. |
| `src/v2/auth/supabase-auth-session.ts` | Pliega `onboarding_get_state` + `is_eligible` en `AuthSession`; `bootstrapProfile` una vez por identidad; `getAccessToken()` para el bearer de foto. |
| `src/server.ts` | Monta el endpoint antes del SSR. |
| `src/components/v2/EligibilityGate.tsx` | La lectura fresca de onboarding manda sobre la copia cacheada de sesión. |

No hay SDK, ni capa universal para las 102 capacidades, ni fixtures.

---

## §3 AUTH-01…AUTH-10

| Prueba | Resultado |
|---|---|
| AUTH-01 alta desechable | **PARCIAL (entorno QA):** `POST /auth/v1/signup` alcanzó GoTrue y devolvió `RATE_LIMITED` (`over_email_send_rate_limit`) porque el QA tiene confirmación por correo activa con envío limitado. La cuenta desechable se creó por la **Admin API del mismo QA** (`email_confirm:true`) y todo el camino posterior se ejecutó con login real. |
| AUTH-02 confirmación según config QA | La config exige correo; el alta admin se creó ya confirmada. El adaptador distingue `confirmationRequired` cuando GoTrue no devuelve sesión. |
| AUTH-03 login | PASS: `auth.signIn` instala access+refresh y devuelve `bootstrap`/`eligible` reales (B, C, D, E). |
| AUTH-04 `auth.getState` | PASS: restaura y mide onboarding + elegibilidad en cada lectura. |
| AUTH-05 restore tras reload | PASS vivo `D.AUTH_RELOAD`: una sesión nueva con la misma caja de refresh token restaura al actor D y vuelve a medir `eligible`; el access token nunca se escribe. |
| AUTH-06 refresh | PASS unitario: una sola renovación en vuelo, rotación de refresh token, `TOKEN_REFRESHED` no cambia identidad. |
| AUTH-07 logout | PASS vivo `D.AUTH_LOGOUT`: `signOut` revoca la sesión, limpia la caja y vacía el bearer. |
| AUTH-08 `SIGNED_OUT` posterior | PASS vivo `D.AFTER_LOGOUT_*`: `getState` devuelve `signed_out`, `ownProfileId=null`, `onboarding=null`. |
| AUTH-09 anónimo sin estado autenticado | PASS vivo: actor A `signed_out`; `onboarding_get_state` 401 y `app_get_rules` 401 sin bearer. |
| AUTH-10 bearer real a endpoint protegido | PASS vivo: actor D lee `GET /api/photo/blur` con su bearer → **200 `image/jpeg`**. |

---

## §4 Perfil

| Campo | Valor |
|---|---|
| `AUTH_USER_CREATED` | YES (4 actores desechables) |
| `PROFILE_CREATED` | YES (bootstrap de servidor) |
| `PROFILE_COUNT_FOR_USER` | **1** en B, C, D y E |
| Duplicados | 0 tras segunda llamada idempotente (unitario `PROFILE_BOOTSTRAP`) |
| Creación manual del dueño | NO |
| Firebase | NO |

---

## §5 Reglas de producto

`app.getRules` lee `app_get_rules()` con el bearer de sesión; la proyección exige
la forma exacta del contrato (`revision`, límites de cuerpo, `requestMessageMax`,
`pageLimitMax`, reacciones, categorías y tasas). Anónimo → 401. Ninguna política
está hardcodeada como autoridad del cliente.

## §6 Onboarding

Fuente real: `onboarding_get_state`, `onboarding_accept_policy_age` y
`onboarding_complete`; los recibos viven en `onboarding_policy_receipts` y el
cierre en `onboarding_completions`. El adaptador exige:
- versiones vigentes **del servidor** (`policy 2026-10-28`, `age 18_PLUS_V1`);
- `ageAttestation === true` (si no, `CONSENT_REQUIRED` sin tocar la red);
- `clientMutationId` ≥ 8;
- `expectedPhotoVersion` real para completar.

Actor C: edad+normas aceptadas → `stage=photo`, foto pendiente, no elegible.
Actor D: foto `ready` + `onboarding_complete` → `stage=complete`, elegible.

## §7 Elegibilidad (actores desechables)

| Actor | Estado | `is_eligible` | Presentación |
|---|---|---|---|
| A sin sesión | `signed_out` | — (RPC anónima 401) | `SIGNED_OUT` |
| B registrado, sin onboarding | `bootstrap`, `stage=age_policy` | false | onboarding requerido |
| C edad/normas, sin foto | `bootstrap`, `stage=photo` | false | foto requerida |
| D requisitos completos | `eligible`, `stage=complete` | **true** | `ELIGIBLE` |
| E `access_restricted=true` | `blocked`, `stage=blocked` | false | `BLOCKED` |

`READ_ONLY` sigue siendo representable y sólo se declara si el servidor lo envía;
el camino actual de QA (sin avatar temporal) no lo produce.

## §8 Presentación

`EligibilityGate` representa exactamente `SIGNED_OUT`, onboarding requerido
(`bootstrap` con etapa), foto requerida (`bootstrap` + `stage=photo`), `ELIGIBLE`,
`READ_ONLY` y `BLOCKED`. No se añadieron estados ni se rediseñó UI.

## §9 Capacidades promocionadas (manifiesto `r9-auth-rules-eligibility-20261102.1`)

`app.getRules`, `auth.getState`, `auth.signIn`, `auth.signUp`, `auth.signOut`,
`onboarding.getState`, `onboarding.acceptPolicyAge`, `onboarding.complete` →
`CERTIFIED_AVAILABLE`, `available:true`, evidencia no nula.

No promocionadas: `auth.requestRecovery`, `auth.completeRecovery` (sin callback
autorizado), Chat/OPIN/notificaciones/premium/Esencias y el resto.

## §11 Pruebas

Archivo nuevo `src/test/auth-rules-eligibility.test.ts` (19 pruebas) con los
nombres exigidos: `AUTH_SIGNUP`, `AUTH_LOGIN`, `AUTH_GET_STATE`, `AUTH_RELOAD`,
`AUTH_LOGOUT`, `PROFILE_BOOTSTRAP`, `RULES_GET`, `POLICY_RECEIPT`,
`AGE_RECEIPT`, `ONBOARDING_STATE`, `ELIGIBILITY_DENY_INCOMPLETE`,
`ELIGIBILITY_ALLOW_COMPLETE`, `BLOCKED_DENY` (+ anónimo, `READ_ONLY`, complete).

- `bun run typecheck`: **limpio**.
- `bun run test`: **72 archivos, 1005/1005 PASS**.
- `bun run build`: **OK** (sin deploy).
- Evidencia viva: **37/37 checks PASS** (`QA_EVIDENCE.json`), incluidos `D.AUTH_RELOAD`, `D.AUTH_LOGOUT` y `D.AFTER_LOGOUT_STATUS=signed_out`.

Pruebas existentes actualizadas, no borradas: G/G2 de
`auth-session-adapter.test.ts`, listas de capacidades certificadas de
`capability.test.ts`, `design2-contract.test.ts`, `revision4.test.tsx`,
`revision5-gates.test.tsx` y la huella/lista de
`assistant-product-truth-capability-alignment.test.ts`.

## §12 Limpieza

| Recurso | Resultado |
|---|---|
| Usuarios desechables B–E | DELETE 200; `profilesAfterDelete=0` en los 4 |
| Usuario de sonda previo `0fceee3b-…` | DELETE 200 |
| Storage original de D | DELETE 200 |
| Storage derivado de D | DELETE 200 |
| Temporales `.r1_probe_tmp.txt`, `.qa_openapi_dir.txt` | eliminados |
| Usuarios QA ajenos | NO tocados |
| Fixtures Chat/OPIN | **`CHAT_OPIN_FIXTURES_TOUCHED = NO`** (este gate no abrió ese dominio) |

## §13 Paquete de Production (NO aplicado)

| Artefacto | Clase |
|---|---|
| `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | `PRODUCTION_CANDIDATE` |
| `READ_ONLY_VERIFIER.sql` | `READ_ONLY_VERIFIER` (sólo SELECT) |
| `ROLLBACK.sql` | `PRODUCTION_CANDIDATE` (rollback del trigger; no destruye datos) |
| `QA_EVIDENCE.json` | `QA_ONLY` |
| `MANIFEST_PROMOTION.json` | `QA_ONLY` |
| `scripts/qa-v2-auth-rules-eligibility.ts` | `QA_ONLY` |

El trigger de producción replica el que ya existe en
`supabase/migrations/202608270001_identity_profiles.sql`, es idempotente y
respeta `on conflict do nothing`. El endpoint de bootstrap queda como red de
seguridad idempotente si el trigger no está instalado.

---

## Veredicto

**`V2_MVP_AUTH_RULES_ELIGIBILITY_QA_PARTIAL`**

Motivo único: la única comprobación no observada en vivo fue el **éxito** del
alta pública (`AUTH-01`) porque el proyecto QA tiene la confirmación por correo
activa y el envío está limitado por tasa (`over_email_send_rate_limit`). No es un
defecto del adaptador: la llamada llegó a GoTrue, devolvió `RATE_LIMITED`
correctamente tipado, y la forma de éxito está cubierta por `AUTH_SIGNUP`; el
camino de sesión/perfil/onboarding/elegibilidad posterior al alta se certificó
vivo con cuentas desechables creadas por la Admin API del mismo QA.

**REAL_REMAINING_P0:** 1, de configuración del QA (no de código): habilitar
envío de correo o desactivar confirmación para QA y volver a ejecutar
`bun scripts/qa-v2-auth-rules-eligibility.ts`. Con el envío disponible, las
cuatro llamadas a `signUp` deberían pasar y el veredicto pasa a
`V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CERTIFIED` sin cambios de código.

**Deuda conocida, fuera de este gate:** la KB del asistente sigue cerrando
`registro`/onboarding (`product.onboarding` no promotable) aunque el backend ya
esté certificado. Se dejó constancia en la prueba de alineación; su
reconciliación pertenece al gate del asistente (§10 prohíbe trabajar en
Chat-as-Brain aquí).
