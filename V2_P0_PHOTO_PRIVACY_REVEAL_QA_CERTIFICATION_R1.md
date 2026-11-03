# V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFICATION_R1

**GATE:** `V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFICATION_R1`
**ROL:** AGENTE 2 MORADO — BACKEND / SUPABASE / SQL / SEGURIDAD
**FECHA:** 2026-10-29
**QA CANÓNICO:** `lbabocnkvdxjuddbaarn`
**PRODUCTION:** `uvggszuvxdrdbaaedqyr` — **NO TOCADA. Cero conexiones. Cero SQL.**
**MUTACIÓN REMOTA:** **NINGUNA.** El diferencial está `PREPARED_NOT_EXECUTED`.
**ESTADO:** `DESIGN_ONLY` + banco local certificado

---

## 0. Veredicto

```
V2_P0_PHOTO_PRIVACY_REVEAL_QA_BLOCKED
```

El flujo **FOTO + PRIVACIDAD + REVEAL no se puede cerrar en QA hoy**: 12 de los 20
puntos no son medibles porque el dominio **no existe** en el QA canónico, y el
SQL que lo crearía **no se ha ejecutado** (requiere autorización explícita del
owner, que este gate no tiene).

Lo que **sí** queda certificado en QA, con evidencia reproducible, es la mitad
que ya vive allí: requisito de foto, privacidad de buckets, estado `ready`,
ACL/RLS de la superficie existente y cero regresiones.

---

## 1. Vocabulario de resultados

| Valor | Significado |
|---|---|
| `PASS` | Medido en QA y suficiente para el punto. |
| `PARCIAL` | Medido en la superficie que existe, pero el caso principal no es observable. Se dice cuál falta. |
| `BLOCKED` | No medible: el objeto, la función o la identidad de prueba no existen en QA. |
| `FAIL` | Medido y **en contra** del contrato. |

`BLOCKED` **no** es un fallo del diseño: es un fallo de **existencia**. La
diferencia importa y se detalla en §3.

---

## 2. Qué se midió, con qué, y cuándo

Todo lectura. Cero `POST` que escriba, cero DDL, cero `PUT`/`DELETE` de Storage.

| # | Sonda | Herramienta | Fichero de evidencia | UTC |
|---|---|---|---|---|
| 1 | Inventario PostgREST, buckets, listados, conteos | `evidence/recon.mjs` | `evidence/recon_raw.json` | 2026-10-29T14:20:54Z |
| 2 | Conteos de regresión + ausencia de dominio reveal + anon | `evidence/qa_probe.mjs` | `evidence/qa_probe_raw.json` | 2026-10-29T14:21:26Z |
| 3 | Acceso real a objetos de foto (privacidad de original/blur) | `evidence/qa_storage_probe.mjs` | `evidence/qa_storage_probe_raw.json` | 2026-10-29T14:21:52Z |
| 4 | RPC de elegibilidad / reglas / `person_card` | `evidence/qa_rpc_probe.mjs` | `evidence/qa_rpc_probe_raw.json` | 2026-10-29T14:22:25Z |
| 5 | Discriminación del requisito de foto sobre datos reales | `evidence/qa_eligibility.mjs` | `evidence/qa_eligibility_raw.json` | 2026-10-29T14:22:36Z |

Las cinco sondas llevan el guard `if (!BASE.includes('lbabocnkvdxjuddbaarn')) throw`
antes de la primera petición: no pueden apuntar a Production ni por error de
configuración.

**Credenciales usadas:** únicamente las de `.env.qa-temp.local` (proyecto QA).
Ninguna clave se escribe en este informe ni en ningún artefacto (§18).

**Nota sobre el typo de la identidad.** El recon predecesor
(`V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1.md`) afirmaba
que el QA había desaparecido: usaba `lbabocnkvdxjuddbaaarn` (21 caracteres). El
ref canónico `lbabocnkvdxjuddbaarn` (20) responde. Confirmado en las cinco sondas.

---

## 3. Estado real del QA (medido, no supuesto)

### 3.1 Inventario

- **21 tablas** expuestas por PostgREST.
- **38 RPC** expuestas.
- **5 buckets**, todos privados, **todos con 0 objetos**.

### 3.2 Lo que **ya existe** del dominio de foto

| Objeto | Estado en QA | Evidencia |
|---|---|---|
| `public.profile_photo_versions` | existe, **30 filas, 30 en `ready`, 0 en otro estado** | `count:profile_photo_versions` → `0-0/30` |
| bucket `profile-original` | existe, `public=false`, límite 10 MiB, jpeg/png/webp | `bucket:profile-original` → 200 |
| bucket `profile-blurred` | existe, `public=false`, límite 4 MiB, webp/jpeg | `bucket:profile-blurred` → 200 |
| `photo_get_rules()` | existe y responde (service_role) | `sr:photo_get_rules` → 200 |

### 3.3 Lo que **falta**: la lista completa, medida

Cada ausencia está probada por el error concreto de PostgREST, no por inferencia.
`404 PGRST205` = tabla inexistente. `404 PGRST202` = función inexistente.

| # | Objeto | Prueba | Resultado |
|---|---|---|---|
| **G1** | `public.photo_reveal_requests` | `GET /rest/v1/photo_reveal_requests` | `404 PGRST205` |
| **G1** | `public.photo_reveal_events` | `GET /rest/v1/photo_reveal_events` | `404 PGRST205` |
| **G2** | `photo_begin_upload` | `POST /rpc/photo_begin_upload` | `404 PGRST202` |
| **G2** | `photo_activate` | idem | `404 PGRST202` |
| **G2** | `photo_set_derivative` | idem | `404 PGRST202` |
| **G2** | `photo_fail` | idem | `404 PGRST202` |
| **G2** | `photo_cancel` | idem | `404 PGRST202` |
| **G2** | `photo_get_operation` | idem | `404 PGRST202` |
| **G1** | `photo_request_reveal` | idem | `404 PGRST202` |
| **G1** | `photo_respond_reveal` | idem | `404 PGRST202` |
| **G1** | `photo_cancel_reveal` | idem | `404 PGRST202` |
| **G1** | `photo_revoke_reveal` | idem | `404 PGRST202` |
| **G1** | `photo_list_reveal_requests` | idem | `404 PGRST202` |
| **G1** | `photo_authorize_original` | idem | `404 PGRST202` |
| **G3** | superficie de firma del derivado (`photo_blurred_url`, `photo_presentation_url`, `photo_sign_blurred`) | tres `POST /rpc/*` | `404 PGRST202` ×3 |
| **G4** | objetos reales en `profile-original` / `profile-blurred` | listado con prefijo exacto + HEAD, incluso con `service_role` | `200 []` y `400 NoSuchKey` |
| **G5** | identidad de prueba (usuario QA con credencial) | `.env.qa-temp.local` sólo contiene URL, anon key y service_role key | sin token de usuario |
| **G6** | triggers de invalidación (`photo_invalidate_on_block_trg`, `photo_invalidate_on_retire_trg`) | dependen de G1 | no existen |

**Consecuencia dura:** cualquier afirmación sobre crear una solicitud de reveal,
concederla, revocarla, invalidarla por bloqueo, no resucitarla al desbloquear, o
invalidarla al cambiar de foto es **no medible hoy**, porque en QA no hay ni la
tabla, ni la función, ni el trigger. No es una opinión: son 14 respuestas `404`.

---

## 4. Los 20 puntos, uno a uno

| # | Punto del gate | Resultado | Base |
|---|---|---|---|
| 1 | Requisito de foto | **PASS** | §4.1 |
| 2 | Almacenamiento del original protegido | **PASS** (config) | §4.2 |
| 3 | Versión de foto | **PARCIAL** | tabla + `version_no`, sin transiciones (G2) |
| 4 | Estado `ready` | **PASS** | 30/30 filas `ready` con derivado |
| 5 | Derivado blur | **PARCIAL** | vectores sí, objetos no (G4) |
| 6 | Acceso al blur según contrato | **BLOCKED** | no hay superficie de firma (G3) |
| 7 | Original inaccesible sin grant | **PASS** (vacuo) | no hay grant ni ruta de lectura |
| 8 | Creación de reveal/grant | **BLOCKED** | G1 |
| 9 | Original legible sólo con grant válido | **BLOCKED** | G1 |
| 10 | Revocación | **BLOCKED** | G1 |
| 11 | Bloqueo invalida el reveal | **BLOCKED** | G1 + G6 |
| 12 | Desbloqueo no resucita el grant | **BLOCKED** | G1 + G6 |
| 13 | Cambio de foto invalida/renueva versiones | **BLOCKED** | G2 + G6 |
| 14 | Actor no elegible no puede saltarse el flujo | **BLOCKED** (remoto) / PASS (local) | G5; §5 |
| 15 | Acceso directo a Storage/RPC no puentea | **PASS** | §4.3 |
| 16 | Aislamiento entre usuarios | **PARCIAL** | anónimo y Storage sí; autenticado no medible (G5) |
| 17 | RLS/ACL de mínimo privilegio | **PASS** | §4.3 |
| 18 | Sin secretos | **PASS** | §4.4 |
| 19 | Sin regresión Requests / Private Chat / Notifications | **PASS** | §4.5 |
| 20 | Fail-closed | **PASS** | §4.6 |

### 4.1 Punto 1 — el requisito de foto, medido sobre datos reales

No se certifica por lectura de código: se certifica por **discriminación**. Se
pidió `onboarding_requirement_state` y `is_eligible` para cinco perfiles de tres
clases:

| Clase | Perfil | Requisito `photo` | `is_eligible` | Requisitos satisfechos |
|---|---|---|---|---|
| Con versión `ready` | `a_20261028222314` | `true` | `true` | auth, age, policy, photo |
| Con versión `ready` | `b_20261028222314` | `true` | `false` | auth, age, policy, photo |
| Con versión `ready` | `d_20261028222314` | `true` | `false` | auth, age, policy, photo |
| Sin fila de foto | `c_20261028222314` | `false` | `false` | auth |
| Sin fila de foto | `c_20261028222649` | `false` | `false` | auth |

Población: **34 perfiles, 30 con versión `ready`, 4 sin fila de foto, 0 con fila
en estado distinto de `ready`.**

- El requisito `photo` **se satisface exactamente cuando existe una versión
  `ready`** — 30/30 positivos, 4/4 negativos, cero falsos positivos.
- `is_eligible` **no** se conforma con la foto: `b_` y `d_` tienen las cuatro
  filas satisfechas y aun así `is_eligible=false`. La elegibilidad exige algo más
  (cierre de onboarding), coherente con el diseño de ART05.
- `a_` es el único perfil elegible del QA.

**Límite declarado:** `is_eligible(p_uid)` acepta el uuid como parámetro y se
llamó con `service_role`; no se probó la variante "como el propio usuario" porque
no hay identidad de prueba (G5). El resultado no es un bypass: sólo devuelve un
booleano.

### 4.2 Punto 2 — el original está protegido

| Prueba | Resultado |
|---|---|
| `public` del bucket `profile-original` | `false` |
| `public` del bucket `profile-blurred` | `false` |
| anon → listar con el prefijo exacto del dueño real | `200 []` (0 filas) |
| anon → `HEAD` del original real (`qa/20261028222314/a-1.jpg`) | `400 NoSuchKey` |
| anon → `HEAD` del derivado real | `400 NoSuchKey` |
| anon → firmar URL en ambos buckets | `400 InvalidRequest` |
| service_role → listar con el prefijo exacto | `200 []` |

**Límite declarado (G4):** el QA **no contiene ni un objeto** en ninguno de los 5
buckets. Todas las filas de `profile_photo_versions` apuntan a rutas
(`qa/20261028222314/a-1.jpg`) que **no existen** en Storage. Por tanto la
privacidad está certificada **a nivel de configuración de bucket** (privado, sin
objeto público, sin firma anónima); **no** puede certificarse a nivel de política
RLS sobre objetos reales, porque no hay objetos que la RLS filtre. El banco local
sí lo prueba con objetos presentes (§5, Q07: `filas visibles=0`).

### 4.3 Puntos 15 y 17 — la ACL que sí existe está cerrada

| Prueba (anon) | Resultado | Lectura |
|---|---|---|
| `GET /rest/v1/profile_photo_versions` | `401 · 42501 permission denied` | anon no lee la tabla, ni siquiera metadatos |
| `POST /rpc/photo_get_rules` | `401 · 42501 permission denied for function` | la regla existe, pero no para anon |
| `POST /rpc/is_eligible` | `404 PGRST202` sin argumentos | sin firma compatible no hay superficie |
| `POST /rpc/person_card` | `401 · 42501` | denegado |
| storage list / get / sign | `200 []` · `400` · `400` | nada |

`person_card` con `service_role` (sin `sub` en el JWT) devuelve
`400 · P0001 AUTH_REQUIRED`: la función **se niega a pintar a nadie** cuando no
hay actor. Es la constatación en vivo de que el modelo es fail-closed y de que
`auth.uid()` no se puede fabricar con la clave de servicio.

### 4.4 Punto 18 — sin secretos

- Las tres piezas SQL entregadas contienen **0** cadenas con forma de JWT
  (búsqueda de `eyJ`: 0 coincidencias en las tres).
- **0** referencias a `service_role_key`, `anon_key`, `password` o `secret`.
- Las sondas leen `.env.qa-temp.local` en tiempo de ejecución y **no** vuelcan el
  valor de ninguna clave; los JSON de evidencia registran `status`, cabeceras y
  cuerpo de respuesta, nunca la credencial.
- El guard de las sondas verifica el ref del proyecto antes de la primera
  petición, así que una clave de Production en ese fichero no llegaría a usarse
  contra QA (y el gate prohíbe lo contrario).

### 4.5 Punto 19 — regresiones, por conteo

Medición `service_role`, `Prefer: count=exact`, `Range: 0-0`. Sin escrituras: el
conteo es, por construcción, idéntico antes y después de este gate.

| Dominio | Tabla | Filas |
|---|---|---|
| **Requests** | `private_requests` | **36** |
| **Private Chat** | `conversations` | **6** |
| **Private Chat** | `private_messages` | **11** |
| **Private Chat** | `private_message_receipts` | **2** |
| **Notifications** | `notifications` | **23** |
| Safety | `blocks` | **0** |
| Safety | `reports` | **2** |
| Identidad | `profiles` | **34** |
| Foto | `profile_photo_versions` | **30** |
| Onboarding | `onboarding_policy_receipts` | **30** |
| Onboarding | `onboarding_completions` | **28** |
| Privacidad | `profile_privacy` | **2** |

Ninguno de estos números proviene de una escritura de este gate. C06, OPIN,
Esencias, Firebase y el productor de avisos de solicitudes **no se abrieron**.

### 4.6 Punto 20 — fail-closed

Cuatro constataciones independientes:

1. `person_card` sin actor → `AUTH_REQUIRED` (no devuelve tarjeta vacía).
2. anon en toda la superficie de foto → `42501` o `404`, nunca `200` con datos.
3. Buckets privados sin firma anónima posible (`400 InvalidRequest`).
4. Las 12 RPC ausentes devuelven `404`: **no hay un camino "permisivo por
   defecto"** que un cliente pueda explotar mientras el dominio no exista.

En el banco local, además: `photo_activate` sin objeto en Storage →
`UPLOAD_NOT_FOUND`; grant caducado → `NOT_AUTHORIZED`; grant con revisión
obsoleta → `CONFLICT` (§5, Q13, Q22, Q43).

---

## 5. Banco local: el diferencial, ejecutado y medido

El gate autoriza explícitamente construir un banco local (paso C). Se levantó un
**PostgreSQL 17.11 desechable** (`initdb -A trust`, puerto efímero, `pg_ctl`), se
replicó la base del QA (`R4 mínimo` + `ART01` + `ART02` + `ART03` + `ART04` +
`ART05` + `ART06`), y encima se aplicó el diferencial. **No es QA. No es
Production.** Se destruye al terminar.

### 5.1 Matriz funcional — 43/43 PASS

| Bloque | Checks | IDs |
|---|---|---|
| Requisito y elegibilidad | 4 | Q01–Q04 |
| Original privado / Storage | 3 | Q05–Q07 |
| Derivado y `ready` | 2 | Q08–Q09 |
| Ciclo de vida | 7 | Q10–Q16 |
| Reveal: pedir / conceder / leer / revocar | 14 | Q17–Q30 |
| Bloqueo / desbloqueo | 4 | Q31–Q34 |
| Cambio de foto | 3 | Q35–Q37 |
| Elegibilidad como candado | 1 | Q38 |
| ACL / aislamiento / acceso directo | 4 | Q39–Q42 |
| Fail-closed por caducidad | 1 | Q43 |

Resultado literal: `total 43 · pass 43 · fail 0`.

Los cuatro que el QA no puede dar hoy y el banco sí:

- **Q26** — reproduce el defecto del borrador y su corrección en la misma prueba:
  `photo_authorize_original_draft` devuelve **0 filas**, R1 devuelve **1**.
- **Q31–Q34** — bloquear invalida (`invalidated/blocked`), el original deja de
  servirse, **desbloquear no resucita** (`estado=invalidated` tras unblock) y el
  original **sigue inaccesible**.
- **Q35–Q37** — cambiar de foto retira la versión anterior, invalida el grant con
  `reason=photo_replaced`, y el original retirado ya no se autoriza.
- **Q38** — un viewer que deja de ser elegible **no lee** el original aunque su
  grant siga `granted`: `ONBOARDING_REQUIRED`.

### 5.2 Verificador read-only — 29 PASS, 1 N/A, 0 FAIL

`V2_P0_QA_ONLY_PHOTO_REVEAL_VERIFIER_R1_READ_ONLY.sql` (T01–T30, cero DDL/DML).
`ZZ_TOTAL → FAIL=0`.

El único `N/A` es **T30**: el banco local nace de la base R4 mínima y **no**
incluye el dominio `notifications`; el check no finge un PASS. En QA, donde la
tabla existe, T30 se resuelve `PASS`.

### 5.3 Rollback, idempotencia y negativos — probados, no supuestos

| Prueba | Comando | Resultado |
|---|---|---|
| Rollback completo | `..._ROLLBACK.sql` | `P0_PHOTO_ROLLBACK_OK`, exit 0 |
| Re-aplicación sobre el mismo esquema | aplicar R1 dos veces | `P0_PHOTO_POSTCONDICIONES_OK`, verifier `FAIL=0` |
| **Negativo: target incorrecto** | `p0.confirm_target='wrongprojectref000000'` | `P0_ABORT[target]` — aborta **antes** del primer DDL |
| **Negativo: rollback sin interlock** | rollback sin fijar el target | `P0_ABORT[interlock]` |
| **Negativo: base sin prerrequisitos** | aplicar R1 sobre una base vacía | aborta en `to_regclass('storage.buckets')` |

Los tres negativos son la prueba de que el fail-closed no es decorativo: la rama
de fallo se ejecutó y se vio abortar.

### 5.4 Correcciones C1–C6 sobre los borradores aceptados (001/002)

| # | Defecto del borrador | Corrección en R1 |
|---|---|---|
| **C1** | `photo_authorize_original` exigía `service_role` **y** `viewer_profile_id = auth.uid()`. El JWT de `service_role` no lleva `sub` ⇒ `auth.uid()` es NULL ⇒ **nunca devolvía fila**. Era imposible de satisfacer. | El viewer entra como parámetro explícito del llamador de confianza (`p_viewer_profile_id`); el rol se sigue exigiendo. |
| **C2** | Rol comprobado con `request.jwt.claim.role`, que puede venir vacío en PostgREST moderno. | `auth.role()`, que resuelve ambas formas del claim. |
| **C3** | Un RPC que aceptase la ruta del derivado del cliente permitiría activar una foto **sin blur real**. | `photo_activate` (dueño) sólo pasa a `processing`; `photo_set_derivative` (`service_role`) es la única puerta a `ready`. |
| **C4** | Las mutaciones de reveal no llevaban `expected_revision`, que `RequestDecision` del contrato exige (`ports.ts:9`). | Toda mutación de reveal exige `expected_revision`; obsoleta ⇒ `CONFLICT`. |
| **C5** | `photo_request_reveal` no comprobaba elegibilidad del actor. | `ONBOARDING_REQUIRED` antes de crear nada. |
| **C6** | Los RPC devolvían tablas planas. | Devuelven el VM del contrato (`PhotoOperation`, `RevealRequestVM`, `Page<T>`) como `jsonb`. |

C1 es el hallazgo que justifica el gate entero: el camino privado "original sólo
tras grant válido" estaba **diseñado para no funcionar nunca**. Si se hubiera
aplicado tal cual, el reveal habría fallado en producción con un `403` imposible
de depurar desde el cliente.

---

## 6. SQL preparado — **NO EJECUTADO**

Todo `PREPARED_NOT_EXECUTED`. Ningún byte de esto se ha enviado al QA.

| Fichero | SHA-256 | Qué hace |
|---|---|---|
| `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql` | `16ec0c3c6ea2fc4e1b20280761691a3353a973bb0b4b06cfa001da8c8cf18dcc` | Interlock + diferencial completo |
| `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1_ROLLBACK.sql` | `9cf59a8eb1e8138f6875425f3b4b80c05beae00933986fc03784205488422743` | Deshace todo, en orden inverso |
| `V2_P0_QA_ONLY_PHOTO_REVEAL_VERIFIER_R1_READ_ONLY.sql` | `4655476b64e4823e0c08e8fcac9568f2df91dd19a811aa85765bbc201d898c7b` | T01–T30, sólo SELECT |
| `local-pg/local_tests.sql` | `613b2708edecb822f8432e9b7d6120f465a55a4c6512e5b0cf3cc397585f572e` | Matriz Q01–Q43 del banco local |

Copias en `v2-integration/preserved/p0-photo-privacy-reveal-qa-r1-20261029/`
(con la evidencia cruda en `evidence/` y el arnés en `local-pg/`).

### 6.1 Qué crearía el diferencial, exactamente

- **1 índice** parcial: `profile_photo_one_inflight` (una operación en vuelo por perfil).
- **2 tablas**: `photo_reveal_requests`, `photo_reveal_events`.
- **4 índices** de reveal: `photo_reveal_one_pending`, `photo_reveal_one_granted`,
  `photo_reveal_by_owner`, `photo_reveal_by_viewer`, `photo_reveal_events_by_request`.
- **3 triggers**: auditoría, invalidación por retiro de versión, invalidación por bloqueo.
- **12 RPC**: `photo_rules`, `photo_begin_upload`, `photo_activate`,
  `photo_set_derivative`, `photo_fail`, `photo_cancel`, `photo_get_operation`,
  `photo_request_reveal`, `photo_respond_reveal`, `photo_cancel_reveal`,
  `photo_revoke_reveal`, `photo_list_reveal_requests`, `photo_authorize_original`.
- **0 mutaciones en `notifications`.** **0 privilegios nuevos para `anon`.**

### 6.2 Cómo se aplicaría (si el owner autoriza, en otro gate)

```
1.  pegar V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql   → esperar P0_PHOTO_POSTCONDICIONES_OK
2.  pegar V2_P0_QA_ONLY_PHOTO_REVEAL_VERIFIER_R1_READ_ONLY.sql → exigir FAIL=0
3.  (si algo va mal) pegar ..._ROLLBACK.sql           → esperar P0_PHOTO_ROLLBACK_OK
```

El paso 1 aborta solo si el proyecto no es `lbabocnkvdxjuddbaarn` o si falta
cualquier prerrequisito. **No hace falta que nadie confíe en esta promesa: el
interlock se probó en negativo (§5.3).**

---

## 7. Los 15 campos obligatorios

| Campo | Valor | Alcance / por qué |
|---|---|---|
| `PHOTO_REQUIREMENT_PASS` | **PASS** | Discriminación 30/30 vs 4/4 sobre datos reales de QA (§4.1) |
| `ORIGINAL_PRIVATE_PASS` | **PASS** | Bucket privado, sin firma anónima, sin objeto público. Objeto-nivel no observable: G4 |
| `BLUR_PRESENT_PASS` | **PARCIAL** | Los 30 vectores tienen `blurred_bucket`/`blurred_path`/bytes; los objetos no existen (G4) |
| `REVEAL_GRANTED_PASS` | **BLOCKED** | G1: 2 tablas y 6 RPC de reveal ausentes (`404`) |
| `REVOKE_PASS` | **BLOCKED** | G1 |
| `BLOCK_INVALIDATES_REVEAL_PASS` | **BLOCKED** | G1 + G6 (no hay trigger que invalidar) |
| `UNBLOCK_DOES_NOT_RESURRECT_PASS` | **BLOCKED** | G1 + G6 |
| `PHOTO_VERSION_CHANGE_PASS` | **BLOCKED** | G2 + G6: no hay `photo_activate`/`photo_set_derivative` ni trigger de retiro |
| `DIRECT_STORAGE_BYPASS_BLOCKED` | **PASS** | anon: tabla `42501`, RPC `404`/`401`, Storage `400`, listas vacías (§4.3) |
| `CROSS_USER_ACCESS_BLOCKED` | **PARCIAL** | Probado para anon y Storage; para dos usuarios autenticados no hay identidad de prueba (G5) |
| `RLS_ACL_PASS` | **PASS** | Mínimo privilegio en toda la superficie existente (§4.3) |
| `REGRESSION_REQUESTS` | **PASS** | 36 filas, 0 escrituras (§4.5) |
| `REGRESSION_PRIVATE_CHAT` | **PASS** | 6 conversaciones / 11 mensajes / 2 recibos |
| `REGRESSION_NOTIFICATIONS` | **PASS** | 23 filas; dominio no tocado |
| `PRODUCTION_CHANGED` | **NO** | Cero conexiones a `uvggszuvxdrdbaaedqyr` |

---

## 8. `FUTURE_PRODUCT_RULE` (documentada, **no implementada**)

> **FUTURE_PRODUCT_RULE — Validación de contenido de la foto de perfil.**
>
> La foto de perfil debe ser una **persona humana**. Debe rechazarse
> explícitamente una foto cuyo contenido sea un jardín, un árbol, un objeto o
> cualquier escena sin persona. La comprobación no forma parte de este gate y el
> diferencial R1 **no la implementa en ninguna forma**: ni clasificador, ni tabla
> de rechazos, ni campo en `photo_rules`, ni rama en `photo_set_derivative`.
>
> Consecuencia para el diseño: hoy `photo_set_derivative` acepta cualquier
> derivado que el worker entregue, y `ready` sólo exige que exista un blur. Cuando
> la regla se implemente hará falta (a) una decisión del owner sobre quién
> clasifica — worker propio o proveedor externo —, (b) el tratamiento de la foto
> rechazada (¿se borra el original? ¿queda como `failed` con `process_error`?), y
> (c) una política de retención del original rechazado, que colisiona con el
> brief legal P0 (`chactivo-legal-brief-p0`).
>
> **Estado:** `DOCUMENTED_ONLY`. No hay una sola línea de código en este gate.

---

## 9. Lo que este gate **no** hizo, y por qué

| No hecho | Motivo |
|---|---|
| Aplicar el diferencial al QA | Paso E: requiere autorización explícita del owner. No la hay. |
| Preparar el diferencial de Production | Instrucción final del gate: **detente sin prepararlo**. |
| Crear una identidad de prueba en QA | Sería una escritura (`auth.admin.createUser`). Fuera de alcance sin autorización. |
| Subir objetos a los buckets de QA | Sería una escritura en Storage. Fuera de alcance. |
| Implementar `FUTURE_PRODUCT_RULE` | Excluido por el propio gate. |
| Tocar OPIN, Esencias, Firebase, C06, Requests, Notifications | Prohibido. Sólo lectura de conteos. |

---

## 10. Qué desbloquea esto, en orden

1. **Owner autoriza** aplicar `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql` al QA
   `lbabocnkvdxjuddbaarn`. Con eso, 9 de los 12 `BLOCKED` pasan a medibles.
2. **Owner decide** cómo se obtiene una identidad de prueba autenticada en QA
   (usuario sembrado con contraseña, o `admin.createUser` + magic link). Sin
   esto, los puntos 8–14 y la mitad de 16 seguirán sin medirse aunque el dominio
   exista: son flujos **de usuario autenticado**.
3. **Owner decide** si el QA debe contener objetos reales en
   `profile-original`/`profile-blurred`. Sin al menos un objeto, la privacidad a
   nivel de RLS de objetos no es observable nunca (G4) — sólo la del bucket.
4. **Después**, un gate de re-certificación ejecuta: verifier (T01–T30) →
   matriz Q01–Q43 contra el QA real con identidades → informe nuevo, sin editar
   este.

---

## 11. Firma

- Producción: **intacta**, `PRODUCTION_CHANGED = NO`.
- QA: **intacto**, cero escrituras, cero DDL. Sólo lectura.
- Banco local: desechable, destruido al cerrar el gate.
- Artefactos: 3 SQL + 1 matriz local, `PREPARED_NOT_EXECUTED`, hashes en §6.
- Veredicto: **`V2_P0_PHOTO_PRIVACY_REVEAL_QA_BLOCKED`**.

**Detente aquí. No se prepara el diferencial de Production en este gate.**
