# V2_P0_PHOTO_PRIVACY_REVEAL_QA_RECERTIFICATION_R1

**GATE:** `V2_P0_PHOTO_PRIVACY_REVEAL_QA_APPLY_AND_RECERTIFICATION_R1`
**QA CANÓNICO:** `lbabocnkvdxjuddbaarn`
**PRODUCTION:** `uvggszuvxdrdbaaedqyr` — **PRODUCTION_CHANGED = NO**
**FECHA:** 2026-10-29 (rev. 2 — dominio aplicado)
**MEDICIÓN:** 2026-10-29T15:12:51Z, 15:13:51Z y 15:14:07Z, sólo lectura desde REST

---

## 0. Veredicto

```
V2_P0_PHOTO_PRIVACY_REVEAL_QA_PARTIALLY_CERTIFIED_AUTH_OR_STORAGE_BLOCKED
```

```
ARTIFACT_APPLIED_TO_QA          = YES   (aplicado por el owner)
STRUCTURAL_VERIFIER             = PASS  (T01..T30, ZZ_TOTAL = FAIL=0, 30 checks)
DOMAIN_PRESENT                  = YES   (23 tablas, 53 RPC)
DOMAIN_STRUCTURALLY_CERTIFIED   = YES
DOMAIN_BEHAVIORALLY_CERTIFIED   = NO    ← necesita actor
AUTHENTICATED_QA_USER_REQUIRED  = YES
END_TO_END_STORAGE_CERTIFIED    = NO    ← 0 objetos en Storage
```

El dominio **está** y responde. Lo que no puedo hacer sin una identidad es
**ejercerlo**: 9 de los 12 RPC nuevos devuelven `AUTH_REQUIRED` cuando los llamo
con `service_role`, porque `auth.uid()` es NULL. Eso no es un defecto — es la
garantía funcionando. Es también la pared exacta donde el gate me manda parar.

---

## 1. Primero: las 14 ausencias ya no son ausencias

Reconfirmado por REST contra el inventario OpenAPI (`GET /rest/v1/` con
`Accept: application/openapi+json`, que no ejecuta ninguna función).

| | Antes (14:20Z) | Ahora |
|---|---|---|
| Tablas | 21 | **23** |
| RPC | 38 | **53** |

**15 RPC nuevas** (12 del dominio + 3 auxiliares):

`photo_activate`, `photo_authorize_original`, `photo_begin_upload`,
`photo_cancel`, `photo_cancel_reveal`, `photo_fail`, `photo_get_operation`,
`photo_list_reveal_requests`, `photo_operation_vm`, `photo_request_reveal`,
`photo_respond_reveal`, `photo_reveal_vm`, `photo_revoke_reveal`, `photo_rules`,
`photo_set_derivative`.

**2 tablas nuevas:** `photo_reveal_requests`, `photo_reveal_events`.

Las 14 que daban `404` en la certificación anterior **están todas presentes**.
Cero ausencias.

---

## 2. Lo que sí queda certificado por comportamiento (sin actor)

### 2.1 Fail-closed del dominio — medido, no leído

Con `service_role` (JWT sin `sub` ⇒ `auth.uid()` NULL), llamando a las funciones
sólo con argumentos válidos para que el fallo sea el del guard:

| RPC | Resultado literal | Qué prueba |
|---|---|---|
| `photo_begin_upload` | `400 · P0001 AUTH_REQUIRED` | existe; guard de identidad primero |
| `photo_activate` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_cancel` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_get_operation` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_request_reveal` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_respond_reveal` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_cancel_reveal` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_revoke_reveal` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_list_reveal_requests` | `400 · P0001 AUTH_REQUIRED` | idem |
| `photo_authorize_original` | `400 · P0001 NOT_AUTHORIZED` | existe; **sólo `service_role` la alcanza** y aun así no autoriza sin grant |
| `photo_rules` | `200` (devuelve la regla) | lectura correcta |

Las **nueve primeras** responden `AUTH_REQUIRED`: existen y se niegan **antes**
de escribir. La décima (`photo_authorize_original`) es la más importante: **el
camino del original no se abre sin concesión**, ni siquiera para el rol de
servicio.

**Integridad de la prueba:** `photo_reveal_events` sigue en **0 filas** después
de todas estas llamadas. Ninguna escritura ocurrió — si alguna de esas funciones
hubiera escrito antes de validar, el contador lo delataría.

### 2.2 ACL y RLS

| Prueba (anon) | Resultado | Lectura |
|---|---|---|
| `GET /rest/v1/photo_reveal_requests` | `401 · 42501` | sin `SELECT`; además RLS activa (verifier T05/T06) |
| `GET /rest/v1/photo_reveal_events` | `401 · 42501` | idem |
| las 12 RPC del dominio | `404 · PGRST202` | PostgREST **no las expone al rol anon**: sin `EXECUTE`, ni siquiera aparecen |
| `POST /rpc/photo_rules` | `401 · 42501 permission denied for function` | explícito |

Y con `service_role` las dos tablas responden `200 []`: existen y están vacías.

### 2.3 Regresiones — conteos idénticos, antes y después de todo

| Dominio | Tabla | Antes (14:58Z) | Después (15:13Z) |
|---|---|---|---|
| Requests | `private_requests` | 36 | **36** |
| Private Chat | `conversations` / `private_messages` / `private_message_receipts` | 6 / 11 / 2 | **6 / 11 / 2** |
| Notifications | `notifications` | 23 | **23** |
| Safety | `blocks` / `reports` | 0 / 2 | **0 / 2** |
| Identidad | `profiles` | 34 | **34** |
| Foto | `profile_photo_versions` | 30 | **30** |
| Onboarding | `onboarding_policy_receipts` / `onboarding_completions` | 30 / 28 | **30 / 28** |
| Privacidad | `profile_privacy` | 2 | **2** |
| Reveal (nuevas) | `photo_reveal_requests` / `photo_reveal_events` | — | **0 / 0** |
| Reglas | `product_rules` / `platform_settings` | 1 / 3 | **1 / 3** |

La aplicación del diferencial no movió una sola fila de ningún dominio existente.

### 2.4 Storage: sigue vacío

Re-medido hoy, después de aplicar:

| Prueba | Resultado |
|---|---|
| `service_role` lista `profile-original` con prefijo exacto | `200 []` |
| `service_role` `HEAD` del original real | `400` |
| anon `HEAD` del original y del derivado | `400` |
| anon lista con prefijo del dueño | `200 []` |
| `profile_photo_versions` con `state=ready` | **30** (apuntando a objetos inexistentes) |

Los buckets siguen con **0 objetos**. La privacidad del original está certificada
a nivel de configuración de bucket; el camino real de lectura/firma **no es
observable**.

---

## 3. Matriz de los 15 puntos pedidos

| # | Prueba | Estado | Motivo exacto |
|---|---|---|---|
| 1 | tablas/RPC visibles | **PASS** | 23 tablas / 53 RPC; 15 RPC y 2 tablas nuevas presentes (§1) |
| 2 | RLS | **PASS** | verifier T05/T06 del owner + `42501` a anon en ambas tablas |
| 3 | ACL | **PASS** | anon fuera de tablas y de las 12 RPC; `photo_authorize_original` sólo `service_role` (§2.2) |
| 4 | `reveal request` | `NOT_RUN_AUTH_USER_REQUIRED` | `AUTH_REQUIRED` |
| 5 | `grant` | `NOT_RUN_AUTH_USER_REQUIRED` | `AUTH_REQUIRED` |
| 6 | `revoke` | `NOT_RUN_AUTH_USER_REQUIRED` | `AUTH_REQUIRED` |
| 7 | `block invalidation` | `NOT_RUN_AUTH_USER_REQUIRED` | hace falta actor que conceda y otro que bloquee |
| 8 | `unblock no resurrect` | `NOT_RUN_AUTH_USER_REQUIRED` | idem |
| 9 | `photo replacement invalidation` | `NOT_RUN_AUTH_USER_REQUIRED` | idem, más subida de una segunda foto |
| 10 | `expiration` | `NOT_RUN_AUTH_USER_REQUIRED` | idem |
| 11 | `cross-user isolation` | `NOT_RUN_AUTH_USER_REQUIRED` | hacen falta **dos** actores |
| 12 | `anon denial` | **PASS** | §2.2 |
| 13 | `authenticated direct-table denial` | `NOT_RUN_AUTH_USER_REQUIRED` | sin token de rol `authenticated` no existe el rol que hay que probar |
| 14 | `idempotency` | `NOT_RUN_AUTH_USER_REQUIRED` | `photo_begin_upload` reutiliza la operación en vuelo **por `auth.uid()`**; sin actor no hay a quién ser idempotente |
| 15 | regresión requests/chat/notifications | **PASS** | §2.3, conteos idénticos |

Extra que el gate anterior dejó abierto y hoy sí tiene respuesta:

| Punto | Resultado |
|---|---|
| original **sin** grant no se sirve | **PASS** — `photo_authorize_original` → `NOT_AUTHORIZED` con `service_role` (§2.1) |
| estructura del dominio (índices, triggers, constraints) | **PASS** — verifier del owner T01–T30, `FAIL=0`; corroborado por REST en existencia |

---

## 4. Por qué no puedo pasar de aquí

`AUTHENTICATED_QA_USER_REQUIRED = YES`.

El `.env.qa-temp.local` contiene **tres** valores: URL, anon key y service_role
key. No hay usuario, correo ni contraseña de prueba. Y `service_role` **no es un
sustituto**, como quedó demostrado nueve veces en §2.1: su JWT no lleva `sub`,
`auth.uid()` es NULL, y todas las funciones del dominio se niegan.

No he inventado una identidad, no he creado una cuenta y no he usado Production.
Eso es exactamente lo que la instrucción manda, y es lo que hice.

**Dato mínimo que falta — uno de estos tres:**

| Opción | Qué necesito | Qué desbloquea |
|---|---|---|
| **A (recomendada)** | Correo + contraseña de **un** usuario sembrado del QA | Todo salvo el aislamiento cruzado (necesita dos) |
| B | Autorización explícita para crear **dos** identidades desechables con `auth.admin.createUser` (escritura en `auth.users`) | Todo: 15/15 puntos |
| C | Dos access tokens ya emitidos (uno por usuario) | Todo |

Con **una** identidad mido: `reveal request`, `grant`, `revoke`, `block
invalidation`, `unblock no resurrect`, `expiration`, `authenticated
direct-table denial`, `idempotency` y el camino positivo de `authorize original`.
Con **dos**, además, `cross-user isolation` y `photo replacement invalidation`
desde el lado del viewer.

**Y para cerrar el extremo a extremo**, además:

| Dato | Qué desbloquea |
|---|---|
| Autorización para subir **1 original + 1 blur** de prueba a los buckets de QA | `END_TO_END_STORAGE_CERTIFIED`: firmar el blur, no firmar el original, autorizar el original sólo con grant válido |

Mientras eso no ocurra, la distinción queda tal cual:

```
DOMAIN_STRUCTURALLY_CERTIFIED  = YES
DOMAIN_BEHAVIORALLY_CERTIFIED  = NO
END_TO_END_STORAGE_CERTIFIED   = NO
```

---

## 5. Campos obligatorios

| Campo | Valor |
|---|---|
| `PHOTO_REQUIREMENT_PASS` | **PASS** |
| `ORIGINAL_PRIVATE_PASS` | **PASS** (configuración de bucket) |
| `BLUR_PRESENT_PASS` | **PARCIAL** — 30/30 vectores, 0 objetos |
| `REVEAL_GRANTED_PASS` | `NOT_RUN_AUTH_USER_REQUIRED` |
| `REVOKE_PASS` | `NOT_RUN_AUTH_USER_REQUIRED` |
| `BLOCK_INVALIDATES_REVEAL_PASS` | `NOT_RUN_AUTH_USER_REQUIRED` |
| `UNBLOCK_DOES_NOT_RESURRECT_PASS` | `NOT_RUN_AUTH_USER_REQUIRED` |
| `PHOTO_VERSION_CHANGE_PASS` | `NOT_RUN_AUTH_USER_REQUIRED` |
| `DIRECT_STORAGE_BYPASS_BLOCKED` | **PASS** |
| `CROSS_USER_ACCESS_BLOCKED` | `NOT_RUN_AUTH_USER_REQUIRED` |
| `RLS_ACL_PASS` | **PASS** |
| `REGRESSION_REQUESTS` | **PASS** (36 → 36) |
| `REGRESSION_PRIVATE_CHAT` | **PASS** (6/11/2 → 6/11/2) |
| `REGRESSION_NOTIFICATIONS` | **PASS** (23 → 23) |
| `PRODUCTION_CHANGED` | **NO** |
| `ARTIFACT_APPLIED_TO_QA` | **YES** |
| `STRUCTURAL_VERIFIER` | **PASS** (owner: T01–T30, `FAIL=0`) |
| `DOMAIN_STRUCTURALLY_CERTIFIED` | **YES** |
| `DOMAIN_BEHAVIORALLY_CERTIFIED` | **NO** |
| `END_TO_END_STORAGE_CERTIFIED` | **NO** |
| `AUTHENTICATED_QA_USER_REQUIRED` | **YES** |

No declaro E2E PASS: Storage no fue probado con objetos reales porque no hay
objetos reales.

---

## 6. Firma

- QA: dominio aplicado por el owner; mis acciones fueron **sólo lectura**.
- Escrituras ocasionadas por esta recertificación: **0** (los contadores lo prueban: `photo_reveal_events` = 0).
- Production: **intacta**.
- Artefactos: sin cambios; hash `16ec0c3c…` sigue siendo el vigente.
- Veredicto: **`V2_P0_PHOTO_PRIVACY_REVEAL_QA_PARTIALLY_CERTIFIED_AUTH_OR_STORAGE_BLOCKED`**.

**STOP — `AUTHENTICATED_QA_USER_REQUIRED = YES`.**
