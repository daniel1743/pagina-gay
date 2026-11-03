> **CORRECCIÓN 2026-10-28 — `V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`**
> Este documento escribe el ref del QA canónico como `lbabocnkvdxjuddbaaarn`
> (21 caracteres). Es un **typo de transcripción**: el ref real es
> **`lbabocnkvdxjuddbaarn`** (20 caracteres, los que tiene toda ref de Supabase).
> Cualquier `NXDOMAIN` o `Invalid project ref format` obtenido sobre la cadena de
> 21 no prueba nada. El proyecto **existe, está activo y responde** (medido:
> PostgREST 200, 13 tablas expuestas, 5 buckets). El texto original se conserva
> como historia; esta nota es la corrección. Fuente única:
> `CHACTIVO_SUPABASE_ENVIRONMENTS.json`. Estado: `LEGACY_QA_DO_NOT_USE` aplica
> sólo a `tjigzcyoogmvdkivypym`, que sí está eliminado.

# V2_P0_CANONICAL_BACKEND_NEW_QA_EXECUTION_AND_CERTIFICATION_R1

**GATE**: `V2_P0_CANONICAL_BACKEND_NEW_QA_EXECUTION_AND_CERTIFICATION_R1`
**MODO**: `NEW_TEMP_QA / MINIMAL_P0 / QA_ONLY / NO_PRODUCTION_MUTATION`
**FECHA**: 2026-10-28
**VEREDICTO**: `V2_P0_CANONICAL_BACKEND_QA_BLOCKED`

> El substrato compila, se instala desde cero, es idempotente y pasa 110/110
> pruebas funcionales — **en un PostgreSQL 17.11 local**, no en el QA Supabase
> que el gate exige. El QA nuevo no pudo crearse. Por eso el veredicto es
> BLOCKED y no CERTIFIED: el artículo certificado es el entorno, no el código.

---

## 1. Respuesta corta

| Pregunta del gate | Respuesta |
|---|---|
| ¿Se creó el QA nuevo? | **NO** — Supabase rechazó la creación (límite de 2 proyectos free por miembro, en las dos organizaciones). |
| `QA_PROJECT_REF` | `NONE` |
| `QA_PROJECT_URL` | `NONE` |
| ¿Se aplicó el substrato? | **SÍ**, completo y en el orden declarado, sobre un PostgreSQL local desechable. |
| ¿Compila e instala? | **SÍ** — 13 archivos, `ON_ERROR_STOP=1`, base nueva creada esa misma sesión. |
| ¿Funciona? | **SÍ** en ese entorno: 110/110 comprobaciones, 0 fallos. |
| ¿Está certificado? | **NO.** El entorno local no es Supabase y no acredita el gate. |
| `PRODUCTION_CHANGED` | **NO** |

---

## 2. Por qué no hay QA: intentos y error exacto

`NEW_TEMPORARY_QA_CREATION = AUTHORIZED` — la autorización existía; el plan, no.

**Intento 1** — `supabase projects create ... --region us-east-2` (la región de Production):
```
Invalid region: us-east-2. Must be one of: ap-northeast-1, ap-northeast-2,
ap-south-1, ap-southeast-1, ap-southeast-2, ca-central-1, eu-central-1,
eu-west-1, eu-west-2, eu-west-3, sa-east-1, us-east-1, us-west-1, us-west-2
```

**Intento 2** — región válida (`us-east-1`), organización de Production:
```
The following organization members have reached their maximum limits for the
number of active free projects within organizations where they are an
administrator or owner: luongquynh3955f@gmail.com (2 project limit).
```

**Intento 3** — segunda organización (`gvrxqgvvrbafsxatlmev`, "codigos qr"): **el mismo
límite**. El cupo es por miembro, no por organización, así que crear en otra org
tampoco lo resuelve.

```
QA_CREATION_ATTEMPTS = 3
QA_CREATION_STATUS   = REFUSED_BY_PLAN_LIMIT
QA_BLOCKER           = FREE_PLAN_2_ACTIVE_PROJECTS_PER_MEMBER
UNBLOCK_ACTION       = liberar un slot (pausar/borrar un proyecto free) o subir de plan
```

No hay nada que yo pueda hacer desde aquí: es un límite de facturación del titular.
El password de base generado para ese QA (`.dbpassword`) **no se consumió** y no se
imprimió nunca.

Tampoco se reutilizó nada: `tjigzcyoogmvdkivypym` (legacy, prohibido) y
`lbabocnkvdxjuddbaaarn` (NXDOMAIN desde el 2026-10-28 18:56Z) no se tocaron.

---

## 3. Qué se ejecutó de verdad, y dónde

Ante el bloqueo, la alternativa honesta no es "no ejecutar nada" sino ejecutar
**todo lo que no requiere Supabase** en el PostgreSQL 17.11 local
(`127.0.0.1:55432`), que emula sólo lo que el substrato toca:
roless `anon`/`authenticated`/`service_role`, `auth.users`, `auth.uid()`,
`storage.buckets`/`objects` y los helpers `storage.foldername/filename/extension`.

**Limitaciones declaradas de este arnés** (por esto no certifica):

1. Los **default privileges** de Supabase no se replican; sólo se concedieron a mano
   las tablas que las pruebas tocan (`profiles`, `profile_privacy`, `product_rules`,
   `platform_settings`).
2. **RLS no se ejerce como PostgREST**: aquí no hay PostgREST ni JWT real; `auth.uid()`
   se alimenta de `request.jwt.claims` falsos.
3. **Auth, Storage y Realtime reales no existen**; Realtime ni siquiera tiene la
   publicación `supabase_realtime`.
4. Las **extensiones gestionadas** y el planificador de Supabase no están.

Conclusión: aquí se prueba **compilación, instalación, orden, idempotencia y lógica**.
No se prueba el entorno. Eso sigue pendiente.

---

## 4. FASE 1–2 · Aplicación del substrato

Orden real ejecutado, idéntico a `00_APPLY_ORDER.md`, con `ON_ERROR_STOP=1`
(una sola sentencia fallida aborta todo):

| # | Archivo | SHA-256 (16 primeros) |
|---|---|---|
| 0 | `local-pg/01_env.sql` (arnés) | `24ae3f82a49e3a8e` |
| 1 | `P0_MINIMAL_SCHEMA_R4_DESIGN_ONLY.sql` | `53bbbc117f9ef2bd` |
| 2 | `V2_P0_ART01_APP_RULES_R1.sql` | `94024d34783da510` |
| 3 | `V2_P0_ART02_SAFETY_R1.sql` | `a638ff5e8c89ca61` |
| 4 | `V2_P0_ART03_PHOTO_RULES_R1.sql` | `1c01b85d9e0c11d1` |
| 5 | `V2_P0_ART04_PRESENCE_R1.sql` | `d33f8b33dc1dd578` |
| 6 | `V2_P0_ART05_ONBOARDING_R1.sql` | `aefa9bf3f25a9875` |
| 7 | `V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | `87965e42879f3cef` |
| 8 | `V2_P0_ART07_REQUESTS_R1.sql` | `293d6165625279e2` |
| 9 | `V2_P0_ART08_PRIVATE_CHAT_R1.sql` | `0c6a6709be28b399` |
| 10 | `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | `c71cf466562a3037` |
| 11 | `local-pg/02_grants.sql` (arnés) | `2013877fbf6eaff9` |
| 12 | `qa/10_fixtures.sql` (arnés, identidades ficticias) | `0b030a86ed77fb34` |

`ART-PHOTO-001/002`: **no se aplicaron porque no existen como artefactos
certificados**. Sólo hay dos borradores
(`agent1-auth-profile-photo-20261025/migrations/drafts/{001,002}`) que el
manifiesto del gate anterior no clasificó. El substrato arranca con
`profile_photo_versions` de R4 (tabla + CHECKs), que es lo que ART05 exige como
dependencia; el **pipeline** (subida, derivado borroso, reveal) no está.

### 4.1 Deriva de SHA — declarada, no silenciada

El gate dice: *"Si el archivo cambia después de calcular SHA: DETENER."*
Cambiaron dos, ambos **por defectos que sólo aparecen al ejecutar**:

| Archivo | Antes | Ahora | Motivo |
|---|---|---|---|
| ART07 | `75419ea3…` | `293d6165…` | `42702`: `conversation_id` ambiguo en `on conflict` al aceptar una solicitud |
| ART08 | `69110c97…` | `0c6a6709…` | `42703`: `client_id` no existe en un QA nacido de R4 (en Production sí, por CH01) |

Se detuvo la secuencia, se corrigieron, se recomputó el manifiesto
(`p0-qa-r1/SHA256SUMS.manifest.txt`, ahora con cabecera de derivas) y **se
rehizo la instalación desde una base nueva** para que ningún paso heredara estado
de la corrida anterior. Ese es el resultado que se reporta.

---

## 5. FASE 3 · Verificadores

Ejecutados sobre la base recién construida:

| Verificador | Resultado |
|---|---|
| `V2_P0_VERIFIER_R1_READ_ONLY.sql` | **9/9 PASS** (§01 APP_RULES, §02 SAFETY, §03 PHOTO_RULES, §04 PRESENCE, §05 ONBOARDING, §06 PROFILE_PRIVACY, §07 REQUESTS, §08 PRIVATE_CHAT, §12 SINGLE_NOTIFICATION_INVARIANT) |
| `V2_P0_MASTER_VERIFIER_R1_READ_ONLY.sql` | **PASS** — E-1..E-6 sin hallazgos |
| `verify-artifacts-static.mjs` | **129 comprobaciones / 0 fallos / `STATIC_PASS`** |

Evidencia del master verifier:

```
 ARTIFACT_OBJECTS                   | tables 10 | functions 28
 NOTIFICATIONS_MUTATIONS_BY_PACKAGE |    0      |     0
 PRODUCERS_ON_PRIVATE_REQUESTS      |    0      |     0
 ELIGIBILITY_PREDICATES             |    1      |     1
```

Estado de la instancia resultante (medido, incluye lo que aporta R4):
20 tablas en `public`, 45 funciones, 7 triggers no internos, 19 policies, 47 índices.

**Idempotencia**: ART01–ART08 reaplicados sobre la misma base → los ocho `ok`,
sin errores ni duplicados. R4 aborta a propósito sobre una base no vacía
(`P0_ABORT: public.profiles ya existe`) y la reconciliación de notificaciones
también (`ABORT[TARGET_STATE]`). Ambas son defensas, no fallos.

---

## 6. FASE 4 · Pruebas funcionales

**110 comprobaciones, 110 pasan, 0 fallan.** Fichero reproducible:
`p0-qa-r1/qa/20_tests.sql`. Identidades ficticias (`a11ce…`) creadas por
`10_fixtures.sql`: cero usuarios, fotos, mensajes o datos de Production.

| Bloque | Qué se probó | Resultado |
|---|---|---|
| **AUTH** | `anon` rechazado en `app.getRules` y `person_card`; sesión válida los ejecuta | PASS |
| **APP_RULES** | 8 claves, 10 campos, `rates = {}`, `revision 2026-10-28`, topes del owner (3000/1/1000/1/500/20), 5 reacciones, 7 categorías | PASS |
| **PHOTO_RULES** | 7 campos, `recipeVersion = blur-v1` | PASS |
| **SAFETY** | block/unblock simétrico e idempotente, report válido, categoría inválida → `INVALID_INPUT`, idempotencia por `clientMutationId` | PASS (ver F-2) |
| **PRESENCE** | join con lease, heartbeat que extiende, heartbeat ajeno → `NOT_FOUND`, sala inexistente/inactiva → `NOT_FOUND`, leave borra, lease vencido → `offline`, vivo → `online` | PASS |
| **ONBOARDING** | etapa `auth_confirmation`/`photo`/`complete`, versión de política ajena → `POLICY_REQUIRED`, sin 18+ → `CONSENT_REQUIRED`, `clientMutationId` corto → `INVALID_INPUT`, 4 requisitos, `is_eligible` verdadero y falso, columnas de sistema readonly, `display_name` editable | PASS |
| **PROFILE** | PersonVM con 11 campos, foto siempre `blurred` con handle opaco `pv:`, `canRequestPrivateChat` por privacidad y por bloqueo, auto-perfil no accionable | PASS |
| **REQUESTS** | envío, idempotencia por mutación, par pendiente único, listados, aceptar/rechazar/cancelar, revisiones, decisión inválida, receptor equivocado, no elegible, `allow_private_requests=false`, invalidación por bloqueo sin tocar `status` | PASS |
| **PRIVATE_CHAT** | hilo, ajenos → `NOT_FOUND`, envío, idempotencia por `client_id`, `reply_to` intra-hilo, `reply_to` fuera → `INVALID_INPUT`, topes de cuerpo, acuses entregado/leído, el emisor no genera recibo propio, bloqueo corta el envío, no elegible | PASS |

### 6.1 C-06 — la prueba obligatoria

```
PRIVATE_REQUEST_NOTIFICATION_COUNT = 1        (creación de la solicitud)
```

Exactamente uno: un destinatario, un actor, una `dedupe_key`. Reenviar con la misma
`clientMutationId`, o con otra sobre un par ya pendiente, **no** produce un segundo
aviso (medido). Si el productor certificado no estuviera adjunto, el resultado sería
**0** — fallo visible, nunca 2.

Aclaración que el número solo no da: **aceptar** la solicitud emite un segundo aviso,
distinto (`private_request_accepted`, al emisor). Total del ciclo = 2, uno por evento.
Rechazar no emite nada (decisión pendiente del owner). Si C-06 se lee como "todo el
ciclo = 1 aviso", entonces **falla**; leído como "una creación = un aviso", pasa.
Lo dejo explícito en vez de elegir la lectura que conviene.

---

## 7. Configuración de producto

```
RATES_STATUS = UNRESOLVED_PRODUCT_CONFIGURATION
```

`rates = {}` se sembró vacío y se verificó vacío. **No se inventó ningún límite.**
Mientras esté vacío no hay tope de tasa declarado; esto **no puede** convertirse en
default de Production por inercia: es una decisión del owner.

```
PRIVATE_CHAT_BODY_MAX = 1000   (Prestado de commentBody.max — OWNER_DECISION_REQUIRED)
```

`ProductRules` no tiene tope para mensaje privado. Se usa el único que el owner fijó
explícitamente y se falla cerrado en el menor conocido. No se creó un campo nuevo.

---

## 8. Banderas de desbloqueo

| Bandera | Valor | Por qué |
|---|---|---|
| `PRESENCE_READY_FOR_FRONTEND_REACTIVATION_REVIEW` | **NO** | Presence pasa localmente, pero el gate exige certificación en QA. **No se reactiva UI.** |
| `PHOTO_BLUR_REVEAL_READY_FOR_FRONTEND_CERTIFICATION` | **NO** | No hay artefactos de foto certificados (sólo borradores) y no hay QA. **No se cambia copy público.** |
| `PHOTO_PIPELINE_PASS` | **NO** — `BLOCKED_NO_CERTIFIED_ARTIFACT` | Sólo existen `drafts/001` y `drafts/002`. |
| `PHOTO_REVEAL_PASS` | **NO** — `BLOCKED_NO_CERTIFIED_ARTIFACT` | Ídem. |

---

## 9. Hallazgos

### F-1 · `42702` al aceptar una solicitud — BLOQUEANTE (corregido en el artefacto)

`requests.respond(accept)` → `get_or_create_direct_conversation` → 

```
ERROR: column reference "conversation_id" is ambiguous
DETAIL: It could refer to either a PL/pgSQL variable or a table column.
CONTEXT: insert into public.conversation_members (conversation_id, user_id) ... on conflict (conversation_id, user_id)
```

Causa: el `returns table (conversation_id uuid, created boolean)` expone un parámetro
de salida con el mismo nombre que la columna, y el `on conflict` es ambiguo. Corregido
con `#variable_conflict use_column` dentro del cuerpo. Sin esa línea, **aceptar una
solicitud es imposible**.

**Riesgo que esto deja abierto, y que no puedo cerrar aquí**: el artefacto
`ART07` sólo crea esa función `if to_regprocedure(...) is null`. En Production la
función **ya existe** (snapshot CH01), así que el arreglo **no se le aplicaría**. Si la
copia de Production tiene el mismo cuerpo y la misma firma, **tiene el mismo 42702**.
Eso hay que medirlo en el diferencial de Production, no darlo por bueno.

### F-2 · Auto-reporte sin guarda — NO BLOQUEANTE

`safety_report('profile', <mi propio id>, …)` se acepta. No hay comprobación de
`target_user_id = reporter_id`. Es una decisión de producto, no un defecto de
seguridad; se registra el comportamiento medido en vez de inventar una garantía.

### F-3 · Falso positivo del master verifier — corregido en el verificador

E-4 marcaba `core_protect_onboarding_fields` como "segunda autoridad de elegibilidad".
No lo es: es el trigger que **prohíbe** al cliente escribir
`access_restricted`/`community_policy_accepted_at`. Se excluyeron las funciones de
trigger (`prorettype <> 'trigger'`) del barrido; el resto de la comprobación no cambia.
Sin esta corrección el verificador habría bloqueado todos los gates siguientes por un
falso positivo.

---

## 10. Lo que este gate NO puede afirmar

- Que el substrato funciona **en Supabase**. No hay QA.
- Que `auth.uid()`, RLS vía PostgREST y los default privileges se comportan igual.
- Que el pipeline de foto existe: **no existe** como artefacto certificado.
- Que Production esté sano: no se leyó ni se escribió Production. `PRODUCTION_CHANGED = NO`.

## 11. Qué desbloquea el gate

1. **Owner**: liberar un slot de proyecto free (o subir de plan). Sin eso no hay QA,
   por muchas vueltas que se den.
2. Con QA vivo: repetir §4–§6 tal cual (`01_env` → R4 → ART01..08 → notificaciones).
   Los archivos y el orden ya están probados; lo que falta es el entorno.
3. Antes de producción: resolver **F-1 contra la copia real** de
   `get_or_create_direct_conversation` en Production, y decidir el tope de mensaje
   privado y el auto-reporte.

---

## 12. Cumplimiento de prohibiciones

`PRODUCTION_MUTATION = NOT_AUTHORIZED` → **no ejecutada**. Cero conexiones de
escritura a Production; cero lecturas de datos de Production.

No se tocó: **OPIN, Esencias, Support backend, Production, SEO, Mercado Pago,
Firebase legacy, Notifications schema/functions/grants**.
(`notifications` sólo se creó **dentro del QA local**, como sustrato de prueba de C-06;
ninguna definición de notificaciones fue modificada.)

No se clonó nada: ni usuarios, ni Auth, ni datos, ni Production.

---

## 13. Veredicto

```
V2_P0_CANONICAL_BACKEND_QA_BLOCKED
```

No por el código —el código compila, instala desde cero, es idempotente y pasa
110/110— sino porque **el gate exige un QA Supabase nuevo y no existe**. Llamar
CERTIFIED a esto sería certificar el arnés y no el producto.

**Parada.** No se diseña ni se ejecuta el diferencial de Production.
