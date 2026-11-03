# V2_P0_REQUESTS_POST_FIX_QA_RECERTIFICATION_R1

- **Fecha:** 2026-10-28
- **Target:** `lbabocnkvdxjuddbaarn` — «Chactivo QA temporal» (único)
- **Modo:** `QA_ONLY / POST_FIX_RECERTIFICATION / REQUESTS + SAFETY_REQUESTS`
- **Precondición aceptada:** el owner ejecutó manualmente
  `V2_P0_REQUESTS_BLOCK_INVALIDATION_SEMANTICS_FIX_R1.sql`
  (sha256 `c3527da4451d998b1fb3d9b916c592b1040adb3015d17f97fa2a71b2c639a3c5`)
- **Veredicto:** `V2_P0_REQUESTS_QA_RECERTIFIED`

> Dos pasadas independientes del arnés, **55/55 checks en cada una**, 0 fallos.
> El defecto que bloqueaba la certificación anterior
> (`409 23505` tras bloqueo → desbloqueo → reenvío) **ya no se reproduce**.
> Producción intacta, Notifications sin mutaciones, `C06_STATUS` sin cambios.

---

## §0 · Campos mandados

| Campo | Valor |
|---|---|
| `REQUESTS_PASS` | **YES** (55/55) |
| `OLD_REQUEST_REMAINS_INVALIDATED` | **YES** |
| `NEW_REQUEST_AFTER_UNBLOCK_CREATED` | **YES** |
| `NEW_REQUEST_ID_DIFFERS` | **YES** |
| `DUPLICATE_OPEN_REQUEST_PREVENTED` | **YES** |
| `QA_ART07_42702` | **NOT_REPRODUCED** |
| `CLIENT_23505_EXPOSED` | **NO** |
| `PRIVATE_REQUEST_NOTIFICATION_COUNT` | **0** |
| `C06_STATUS` | **`C06_BLOCKED_MISSING_PRODUCER`** (sin cambios) |
| `PRODUCTION_CHANGED` | **NO** |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **0** |
| `DOMAIN_MUTATIONS_OUTSIDE_REQUESTS_SAFETY` | **0** (fixtures de identidad: §1.3) |

**Evidencia reproducible:** `v2-integration/preserved/p0-qa-requests-recert-r1/`

| Archivo | sha256 |
|---|---|
| `recert.mjs` (arnés de los 12 tests) | `673cecbb4fe3b87dddde91573fdc619935a913d4d90eb036df7531334264699f` |
| `concurrency.mjs` (sonda de carrera, §6) | `34b12b956a032ecc06eec54e87f4ccf3b5e6c7986c994c05e402d25237b18c27` |
| `REQUESTS_RECERT_RUN.json` (pasada 2, la certificada) | `1eb75dc71a3171e2d6e200aeb5e8beb2de9124feb7ea53c3ad1fe571d12666a8` |
| `REQUESTS_RECERT_RUN_pass1_20261028225144.json` (pasada 1, preservada sin editar) | `4273c53e38d7218799f0e89c78fbc4c16efddde2a36fbea0bd63fa5040de8fe8` |
| `CONCURRENCY_RUN.json` | `b6e52db3ad82245e0b1e10d56241427598931134675283655785b8beb4f35ec2` |

Cada JSON contiene las **88 llamadas** de su pasada con petición y respuesta
completas, más los 55 checks con su detalle medido.

---

## §1 · Qué se ejecutó

### 1.1 Dos pasadas, misma lógica

| pasada | ventana UTC | llamadas | checks | fallos |
|---|---|---|---|---|
| 1 (`20261028225144`) | 22:51:44 → 22:52:05 | 88 | 55 | **0** |
| 2 (`20261028225442`, certificada) | 22:54:42 → 22:54:59 | 88 | 55 | **0** |

La pasada 1 se hizo con la revisión del arnés previa a un arreglo cosmético:
`HERE` se calculaba con `new URL(import.meta.url).pathname`, que **no decodifica
`%20`** y escribió el JSON en una ruta literal
`Desktop/proyectos%20desplegados%20importante/…`. El archivo se copió (verificado
con `cmp`, idéntico) a su sitio correcto, se preservó como `…_pass1_…json`
**sin editarlo**, y el arnés se corrigió con `fileURLToPath` antes de la pasada 2.
La lógica de los 12 tests no cambió; la pasada 2 es la que se certifica y es la
que produce el SHA publicado.

> **Resto pendiente de limpieza, declarado:** el árbol espurio
> `C:\Users\Lenovo\Desktop\proyectos%20desplegados%20importante\` sigue en disco.
> Contiene **un solo archivo**, la copia ya trasladada del JSON de la pasada 1.
> No lo he borrado porque la herramienta bloqueó la eliminación recursiva; el
> comando para quitarlo está en §8.

### 1.2 Identidades

Tres identidades **nuevas y frescas** por pasada, creadas con la Admin API
(`email_confirm: true`) contra el QA; ninguna de Production, ninguna de Firebase.
Pasada 2:

| papel | id | correo |
|---|---|---|
| A (actor) | `79401739-5ec6-4e79-b90d-0f771935aa8d` | `qarecrt-20261028225442-a@example.invalid` |
| B (receptor) | `2c9c6be9-0ac3-4832-a777-817babdc5c4e` | `…-b@example.invalid` |
| C (tercero) | `7066daeb-63e0-4f6f-ad81-0087ae1fc67d` | `…-c@example.invalid` |

Pasada 1: `b7235784…`, `3732d0dd…`, `870282d5…`.

### 1.3 Fixtures, y por qué esto no es certificar Photo ni Onboarding

Para que `requests_send` sea alcanzable, el actor **tiene que ser elegible**, y la
elegibilidad exige foto `ready` + recibo de política/edad + completion. Por eso
cada identidad recibió: perfil (service_role), una fila
`profile_photo_versions` en `state='ready'` (service_role) y el par
`onboarding_accept_policy_age` + `onboarding_complete` (RPC, como lo haría el
cliente).

Esto es **siembra de identidad, la ruta que R4 declara** («los perfiles los siembra
el owner con service_role»), no una certificación de los dominios Photo u
Onboarding: **no se invocó ningún RPC de foto** (ni revelado, ni reglas, ni
moderación) y **no se midió ni se tocó Presence, OPIN ni Esencias**. `is_eligible`
se consultó sólo como precondición (check `S-01`).

### 1.4 Sin SQL, sin esquema, sin Production

Todo por PostgREST y GoTrue con las claves de `.env.qa-temp.local`. No se ejecutó
`supabase db push` / `db reset` / `link`, ni nada que dependa de
`supabase/.temp/project-ref`. Ninguna llamada fue a `uvggszuvxdrdbaaedqyr`.

---

## §2 · Los 12 tests obligatorios

La columna «check» remite a `REQUESTS_RECERT_RUN.json → checks[].id`.

| # | Test pedido | Resultado | checks | Qué se midió |
|---|---|---|---|---|
| 1 | send → pending | **PASS** | `Q-01`, `Q-01b` | `200`, `status=pending`, `direction=outgoing`, `revision=1`; fila cruda `status=pending`, `reason_code=NULL` |
| 2 | duplicate send → contrato esperado | **PASS** | `Q-02a`…`Q-02d` | mismo `client_mutation_id` → misma fila (`200`, mismo id); **otro** `client_mutation_id` → misma fila, **no** crea una segunda abierta; 0 × `409`/`23505`; abiertas A→B = 1 |
| 3 | block → request vieja proyectada `invalidated` | **PASS** | `Q-03a`…`Q-03f` | bloqueo confirmado; cruda `status=pending` + `reason_code=blocked`; VM `invalidated` para emisor y receptor; `canAccept/canReject/canCancel=false`; `respond` → `BLOCKED`; `send` bloqueado → `BLOCKED` |
| 4 | unblock → vieja **sigue** `invalidated` | **PASS** | `Q-04a`…`Q-04d` | desbloqueo confirmado; cruda sigue `pending`+`blocked`; VM sigue `invalidated`; aceptarla tras desbloquear sigue `BLOCKED` (no resucita) |
| 5 | send after unblock → nueva request PASS | **PASS** | `Q-05`, `Q-05b`, `Q-05c` | **`200` `pending`** (era `409 23505`), sin `open_pair_idx` en el mensaje; fila real con `reason_code=NULL` |
| 6 | nueva request tiene ID diferente | **PASS** | `Q-06`, `Q-06b` | ids distintos; las dos filas coexisten (una `blocked`, una abierta) |
| 7 | segundo open request simultáneo impedido | **PASS** | `Q-07a`…`Q-07d` | `send` repetido devuelve la abierta vigente; abiertas = 1; **sonda de unicidad**: `INSERT` directo con `service_role` de otra abierta → `409 23505 «private_requests_open_pair_idx»`; la sonda no dejó fila (`PROBE_INSERTED` ausente) |
| 8 | accept | **PASS** | `Q-08a`…`Q-08g` | `accepted`; conversación creada; repetir accept idempotente; cruda `accepted`+`reason_code NULL`; la conversación tiene **exactamente** los dos actores; `get_or_create_direct_conversation` devuelve la misma con `created=false` |
| 9 | reject | **PASS** | `Q-09a`…`Q-09e` | `rejected` en la VM y en la fila cruda (**no** `declined`, **no** `invalidated`); sin acciones; libera el hueco |
| 10 | cancel | **PASS** | `Q-10a`…`Q-10e` | `cancelled`; repetido idempotente; `respond` a cancelada → `CONFLICT`; libera el hueco |
| 11 | bloqueo posterior invalida sólo la open actual | **PASS** | `Q-11a`…`Q-11i` | A→B y A→C abiertas a la vez; bloqueo de B invalida **sólo** A→B; A→C sigue `pending` con `canCancel` y C la ve aceptable; `accepted`/`rejected`/`cancelled` intactos; la vieja del primer bloqueo sigue `blocked`; el desbloqueo final no resucita |
| 12 | `CLIENT_23505_EXPOSED` | **NO** | `Q-12`, `Q-12b` | de las llamadas con token de cliente, **0** devuelven `409` o contienen `23505`; **0** contienen `42702` |

Ids de la pasada 2 (para auditar fila a fila con `service_role`):

| fila | id | estado final |
|---|---|---|
| r1 (invalidada por el 1.º bloqueo) | `985431cd-5246-4c3e-8acb-9c6907cdb575` | `pending` + `reason_code=blocked` |
| r2 (creada tras desbloquear) | `2bb1e9e0-349a-4dc9-8478-d640285702ca` | `accepted` → conv `bc38aa2e-38b6-4210-9cd3-147724b640e6` |
| r3 | `f560fa29-4bea-4ac8-9815-2bc91cbb6bab` | `rejected` |
| r4 | `2b64a0a2-ae6f-4b2e-9b13-52be6c01a1e2` | `cancelled` |
| r5 (2.º bloqueo) | `92493903-ed00-4333-8ed8-c748a3b91dd9` | `pending` + `reason_code=blocked` |
| r6 (A→C) | `f81f3d92-92a5-4228-b2c0-ccf543a1b63e` | `pending`, `reason_code=NULL` |

---

## §3 · Que el fix está realmente aplicado: la prueba es estructural, no sólo de color

`Q-05` pasando ya distingue los dos predicados, porque con el índice viejo esa
llamada **no puede** pasar. Pero hay una segunda prueba, más fuerte, y es de
estado: al final del recorrido existen para la **misma pareja A→B** una fila
`pending` con `reason_code='blocked'` (r1) y otra fila `pending` con
`reason_code IS NULL` (r2, luego `accepted`). **Ese par de filas es imposible
bajo `where status='pending'`** y sólo es posible si el índice excluye
`reason_code='blocked'`.

Y la unicidad sigue viva: la sonda de `service_role` (`Q-07c`) recibió
`409 duplicate key value violates unique constraint "private_requests_open_pair_idx"`.
Es decir: el índice **con ese nombre** existe, es único y sigue impidiendo dos
abiertas.

No hay canal SQL, así que **no he leído `pg_indexes`**: la definición del índice
está probada por comportamiento, no por catálogo. Se declara como tal.

---

## §4 · Notificaciones — medido, no corregido

Sólo lecturas (`GET` con `service_role`); `NOTIFICATIONS_DOMAIN_MUTATIONS = 0`.

| medida | valor |
|---|---|
| filas nuevas en `notifications` desde el inicio de la pasada | **0** |
| avisos con `resource_type='private_request'` o `resource_id ∈ {r1…r6}` | **0** |
| `PRIVATE_REQUEST_NOTIFICATION_COUNT` | **0** |
| `C06_STATUS` | **`C06_BLOCKED_MISSING_PRODUCER`** |

Es decir: el fix **no** introduce avisos. Una solicitud sigue produciendo **0**
donde el contrato dice que debe haber 1: el productor certificado no está
adjunto. C-06 **no se ha tocado aquí**, tal y como pedía el gate.

---

## §5 · Alcance real de la evidencia

Lo que esta re-certificación demuestra:

- El camino REQUESTS completo (enviar, duplicar, bloqueo, desbloqueo, reenvío,
  aceptar, rechazar, cancelar, invalidación selectiva) se comporta según el
  contrato, en las dos pasadas.
- El `409` que bloqueaba la certificación anterior está cerrado.
- La unicidad de la solicitud abierta sigue siendo una garantía de base de datos,
  no sólo del RPC.
- `rejected` es el vocabulario real del QA (sin CHECK heredado): la deriva
  `declined` que sí existe en Production **no** se reproduce aquí.

Lo que **no** demuestra:

- No prueba cómo se comportará en **Production**, cuya tabla tiene un `CHECK` de
  `status`, dos índices gemelos y `message <= 300`. Eso es el diferencial, y el
  gate dice explícitamente que no se prepare todavía.
- No ejercita Presence, Photo, Onboarding, OPIN, Esencias, ni chat privado por
  mensajes (se creó la conversación del accept, pero no se envió ningún mensaje).
- No mide concurrencia real extremo a extremo (§6).

---

## §6 · Sonda de carrera (fuera de los 12, declarada)

`requests_send` **no tiene** bloque `exception when unique_violation` (verificado
por inspección de ART07-R3, líneas de `requests_send`: 87, ninguna coincidencia).
Por eso lancé una sonda aparte, `concurrency.mjs`, con identidades nuevas:
ráfagas de 2, 2 y 6 envíos simultáneos desde el mismo actor al mismo destino
(`CONCURRENCY_RUN.json`, 22:54 UTC).

| caso | envíos en paralelo | `2xx` | `409/23505` | ids distintos devueltos | abiertas resultantes |
|---|---|---|---|---|---|
| A (ids distintos) | 2 | 2 | **0** | 1 | 1 |
| B (mismo `client_mutation_id`) | 2 | 2 | **0** | 1 | 1 |
| C (ráfaga) | 6 | 6 | **0** | 1 | 1 |

`CONCURRENCY_23505_LEAKED = NO`, `CONCURRENCY_SINGLE_OPEN_PRESERVED = YES`.

**Pero hay que leerlo con cuidado y no venderlo como lo que no es:** en las tres
ráfagas **todas las llamadas devolvieron el mismo id**. Eso significa que la
llamada perdedora encontró la fila ganadora ya confirmada en su `SELECT` de
deduplicación: las transacciones **no llegaron a solaparse**. La sonda no provocó
el interbloqueo de inserción, así que **no demuestra** que la carrera sea
imposible; deja la carrera en `UNKNOWN`, no en `PASS`. Lo que sí demuestra es que
la presión normal (6 clientes a la vez) no produce ni un `23505` visible.

Una pasada anterior de esta sonda (sólo casos A y B, 22:52 UTC) dio el mismo
resultado; su JSON fue sobrescrito al añadir el caso C y no se conserva como
artefacto. Se declara para que la numeración de archivos cuadre.

---

## §7 · Deudas que este gate NO cierra

| deuda | estado | por qué no aquí |
|---|---|---|
| `C-06` — productor de avisos de solicitud ausente | abierta | el gate dice explícitamente «NO corregir C-06 aquí» |
| Diferencial con Production (índice gemelo, `CHECK status` con `declined`, `message <= 300`) | abierta | «NO preparar Production todavía» |
| Carrera `insert` vs `insert` en `requests_send` | `UNKNOWN` (§6) | requiere control de transacción, no disponible por PostgREST |
| `safety_report_status` ejecutable por `authenticated` (desviación de ART02) | abierta | fuera del alcance de este gate |

---

## §8 · Estado en que queda el QA

- 3 identidades nuevas + 6 solicitudes (2 bloqueadas-invalidadas, 1 aceptada con
  conversación, 1 rechazada, 1 cancelada, 1 abierta A→C) por la pasada 2, más lo
  mismo de la pasada 1, más **6 identidades y 5 solicitudes abiertas** de la
  sonda de concurrencia (dos ejecuciones: 2 usuarios en la primera, 4 en la
  segunda). Nada borrado.
- La pareja A→B de cada pasada queda **desbloqueada** al final (el guion desbloquea
  para probar que no resucita).
- **Nada de Production ha sido tocado.**

Limpieza pendiente fuera del repo (árbol espurio del §1.1), para ejecutar a mano:

```powershell
Remove-Item -LiteralPath 'C:\Users\Lenovo\Desktop\proyectos%20desplegados%20importante' -Recurse
```

---

## §9 · Veredicto

```
V2_P0_REQUESTS_QA_RECERTIFIED
```

Los 12 tests obligatorios pasan, dos veces, con `0` fallos sobre `55` checks; el
defecto `409/23505` no se reproduce; la invalidación por bloqueo no resucita; la
unicidad se conserva en la base; `CLIENT_23505_EXPOSED = NO`;
`QA_ART07_42702 = NOT_REPRODUCED`; `PRIVATE_REQUEST_NOTIFICATION_COUNT = 0` y
`C06_STATUS = C06_BLOCKED_MISSING_PRODUCER` sin cambios.

**Detenido aquí.** No se ha preparado el diferencial de Production.
