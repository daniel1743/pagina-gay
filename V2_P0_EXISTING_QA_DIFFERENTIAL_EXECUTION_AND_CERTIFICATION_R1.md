# V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_AND_CERTIFICATION_R1

- **Fecha:** 2026-10-28
- **Target único:** `lbabocnkvdxjuddbaarn` — «Chactivo QA temporal»
- **Modo:** `QA_ONLY / OWNER_MANUAL_SQL_EXECUTION / POSTRUN_CERTIFICATION`
- **Gate anterior:** `V2_P0_EXISTING_QA_DIFFERENTIAL_READY_FOR_REVIEW` → `APPROVED_FOR_QA_EXECUTION`
- **Veredicto de este gate:** `V2_P0_EXISTING_QA_CERTIFICATION_BLOCKED`

> **Causa del bloqueo:** `OWNER_MANUAL_EXECUTION_PENDING`. El paquete **no se ha ejecutado** y no existe canal SQL desde este agente. Todo lo que depende de una medición posterior a la ejecución queda, por tanto, sin valor asignado — no se declara PASS nada que no se haya medido.

---

## §0 · Campos mandados

| Campo | Valor |
|---|---|
| `QA_PROJECT_REF` | `lbabocnkvdxjuddbaarn` |
| `PACKET_SHA_MATCH` | **`YES`** |
| `VERIFIER_SHA_MATCH` | **`YES`** |
| `EXECUTION_PACKET_RESULT` | `NOT_EXECUTED` (sin canal; ver §2) |
| `VERIFIER_FAIL_COUNT` | `NOT_MEASURED` |
| `TABLE_EDITOR_VS_POSTGREST_DELTA_CAUSE` | **`UNRESOLVED`** (requiere el CENSO del verifier; ver §8) |
| `QA_RELATIONS_BY_RELKIND` | `NOT_MEASURED` |
| `READ_ONLY_QA_OBJECTS` | `NONE_CREATED_BY_THIS_GATE` (0 objetos creados) |
| `APP_RULES_PASS` | `NOT_MEASURED` |
| `SAFETY_PASS` | `NOT_MEASURED` |
| `PRESENCE_PASS` | `NOT_MEASURED` |
| `PHOTO_RULES_PASS` | `NOT_MEASURED` |
| `FULL_PHOTO_BLUR_REVEAL_PASS` | **`NO`** (no se puede afirmar; ver §6) |
| `ONBOARDING_PASS` | `NOT_MEASURED` |
| `ELIGIBILITY_REACHABLE` | `NOT_MEASURED` (hoy expone `is_eligible` de R4; el P0 la redefine) |
| `PROFILE_PRIVACY_PASS` | `NOT_MEASURED` |
| `REQUESTS_PASS` | `NOT_MEASURED` |
| `PRIVATE_CHAT_PASS` | `NOT_MEASURED` |
| `QA_ART07_42702` | `NOT_MEASURED` (no reproducible: `private_requests` no existe aún) |
| `PRIVATE_REQUEST_NOTIFICATION_COUNT` | `NOT_MEASURABLE` hasta ejecutar |
| `C06_STATUS` | `PENDING_MEASUREMENT` — predicción estructural: **0** ⇒ `C06_BLOCKED_MISSING_PRODUCER` |
| `PRESENCE_QA_CERTIFIED` | **`NO`** |
| `PRESENCE_READY_FOR_FRONTEND_REACTIVATION_REVIEW` | **`NO`** |
| `PHOTO_BLUR_REVEAL_READY_FOR_FRONTEND_CERTIFICATION` | **`NO`** |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **`0`** |
| `PRODUCTION_CHANGED` | **`NO`** |

---

## §1 · Verificación de los artefactos congelados

Recalculado en este gate, sobre las dos copias (raíz del repo y `v2-integration/preserved/p0-qa-differential-r1/deliverables/`):

| Artefacto | SHA-256 recalculado | Esperado | Resultado |
|---|---|---|---|
| `V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_PACKET_R1.sql` (2.949 líneas / 125.689 B) | `064697d74aa11bce746dce8b4af178c9efdd1dd72c1a40ba33cfb4487776afa8` | idéntico | **`PACKET_SHA_MATCH = YES`** |
| `V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql` (486 líneas / 25.258 B) | `016f200a27fc6907f907cbf33623d6fef6c2b026ac3c42072c6fafea8d94e599` | idéntico | **`VERIFIER_SHA_MATCH = YES`** |

Las cuatro lecturas coinciden dos a dos: **no hay `ABORT_ARTIFACT_CHANGED`**. Ninguno de los dos ficheros se ha modificado en este gate.

---

## §2 · Canal de ejecución SQL: `UNAVAILABLE`

`QA_SQL_EXECUTION_CHANNEL = UNAVAILABLE`, reconfirmado en vivo en este gate (no de memoria):

| Vía | Estado medido | Por qué no sirve |
|---|---|---|
| Variables de entorno (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `PGPASSWORD`) | **ausentes** | no hay credencial de sesión SQL |
| `.env.qa-temp.local` (el del QA canónico) | contiene sólo `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | 0 coincidencias de `DB_PASSWORD` / `DATABASE_URL` / `POSTGRES_URL` / `ACCESS_TOKEN` |
| `supabase/.temp/project-ref` | `uvggszuvxdrdbaaedqyr` = **Production** | cualquier `db push` / `db reset` / `link` iría a Production. **No se ha usado ni se usará en este gate.** |
| API de datos (PostgREST) | HTTP 200 con `service_role` | sirve para **leer y ejecutar RPC**, no para DDL/SQL arbitrario |
| Management API | sin token | además el proyecto QA pertenece a otra cuenta |

No se ha improvisado ninguna vía alternativa. **No se ha ejecutado SQL en ningún entorno.**

---

## §3 · Estado del QA inmediatamente antes de este gate

Medición en vivo (OpenAPI + sondas HTTP con `service_role`):

- **13 relaciones expuestas** en `public`: `baul_cards`, `conversation_members`, `conversations`, `messages`, `notifications`, `onboarding_completions`, `opin_posts`, `platform_settings`, `private_messages`, `profile_photo_versions`, `profiles`, `rooms`, `user_preferences`.
- **9 RPC expuestas:** `current_policy_version`, `is_conversation_member`, `is_eligible`, `notification_emit`, `notification_preferences_get`, `notification_preferences_update`, `notifications_mark_all_read`, `notifications_mark_read`, `notifications_unread_count`.
- **Las 8 tablas del diferencial siguen en 404:** `product_rules`, `private_requests`, `presence_leases`, `profile_privacy`, `blocks`, `reports`, `private_message_receipts`, `onboarding_policy_receipts`.
- `POST /rest/v1/rpc/app_get_rules` → **404**.

Conclusión: **el paquete no se ha aplicado**. El QA está en el estado exacto que describió el preflight (`R4 + notifications + user_preferences`). Es coherente y esperado; no es un fallo.

Sin cambios respecto a la aceptación: no se ha creado, borrado ni modificado ningún objeto del QA en este gate.

---

## §4 · FASE 1 — Instrucciones exactas para el owner

> Estas instrucciones son el entregable operativo del gate. Están escritas para pegarse y seguirse literalmente.

### Paso 0 — Abrir el proyecto correcto (no dar nada por supuesto)

1. Entrar en Supabase Dashboard y seleccionar el proyecto **«Chactivo QA temporal»**.
2. **Verificar visualmente el Project Ref** en los **tres** sitios donde aparece, antes de pegar nada:
   - la URL del navegador: `supabase.com/dashboard/project/**lbabocnkvdxjuddbaarn**`;
   - *Project Settings → General → Project ID*;
   - el nombre del proyecto en el selector: **Chactivo QA temporal**.
3. Comprobar el ref carácter a carácter contra `lbabocnkvdxjuddbaarn` (20 caracteres). **No** debe ser `uvggszuvxdrdbaaedqyr` (Production).

> El ref malformado de 21 caracteres `lbabocnkvdxjuddbaaarn` está clasificado `MALFORMED_PROJECT_REF / DO_NOT_USE` y no aparece en ningún sitio de este gate.

### Paso 1 — Ejecutar el paquete

1. *SQL Editor → New query*.
2. Pegar el contenido **íntegro** de `V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_PACKET_R1.sql` (2.949 líneas, 125.689 B) — **del primer `-- =====` al último `FIN DEL PAQUETE`**, sin recortar.
3. Antes de pulsar *Run*, confirmar que la **primera sentencia ejecutable** del buffer es:
   ```sql
   set p0.confirm_target = 'lbabocnkvdxjuddbaarn';
   ```
   Si esa línea no está en el buffer, el preflight aborta por diseño. Debe ir **en el mismo batch** que el resto: el `set` es de sesión y no sobrevive a otra pestaña ni a otra ejecución.
4. *Run*.

**Qué significa que salga bien:** la ejecución termina **sin excepción**, con el aviso final:

```
NOTICE: P0_DIFF_POSTCONDICIONES_OK
```

y el aviso previo de ACL:

```
NOTICE: P0_DIFF_ACL_OK: las dos funciones dinámicas quedan sin EXECUTE para anon
```

Durante el recorrido aparecerán los avisos `P0_DIFF_*` de preflight y de cada artifact. **No son errores.**

**Qué significa que salga mal:** si aparece cualquier excepción, el paquete aborta y **no se repara a mano**. Mensajes de aborto previstos, con su significado:

| Excepción | Significado |
|---|---|
| `P0_DIFF_ABORT[interlock]` | falta el `set p0.confirm_target` en el mismo batch |
| `P0_DIFF_ABORT[no es el QA canónico]` | falta el bucket `profile-original`: **no es el QA**. Detenerse. |
| `P0_ABORT: … ya existe` | artefacto previo incompatible: **detenerse y reportar**, no borrar |
| `P0_DIFF_POSTCONDICIONES_FALLAN: …` | lista de lo que faltó, separada por `|` |

**Cómo reportar el fallo:** copiar el bloque de error completo (mensaje + `DETAIL` + `HINT` si los hay) y **no ejecutar el verifier**.

**Si el editor se atasca por tamaño:** dividir en los marcadores de bloque, en este orden y sin alterar el contenido de ningún bloque:

```
BEGIN ART01 (l.119) · ART02 (l.295) · ART03 (l.666) · ART04 (l.783)
ART05 (l.967) · ART06 (l.1430) · ART07 (l.1685) · ART08 (l.2313)
PASO 8b (l.2836) · PASO 9 (l.2866)
```

Cada bloque es autocontenido e idempotente. **El preflight (l.39–118) debe ir siempre primero y completo, junto con su `set`.** El PASO 9 va al final: es el que dice si todo quedó bien.

### Paso 2 — Ejecutar el verifier (sólo si el Paso 1 terminó en `POSTCONDICIONES_OK`)

1. *SQL Editor → New query* (pestaña nueva).
2. Pegar **íntegro** `V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql` (486 líneas). Es **READ ONLY**: 30 `SELECT`, cero escrituras.
3. *Run* y **copiar las tres secciones de resultado completas**, sin recortar:
   - **CENSO** (`pg_class` por `relkind`) → cierra el 13 vs ~17;
   - **INVENTARIO** (relaciones, RLS, policies, triggers, `reltuples`);
   - **CHECKS** (filas `T…Y`, más la fila resumen `ZZ_TOTAL`).

**Qué significa que salga bien:** en `ZZ_TOTAL`, `FAIL = 0`. Las filas `INFO` (dominio Notifications) se reportan aparte y **no** cuentan como fallo.

### Paso 3 — Enviar el resultado

Para cerrar la certificación hacen falta exactamente tres cosas:

1. el aviso final del paquete (`P0_DIFF_POSTCONDICIONES_OK`) o el error literal si abortó;
2. las tres secciones del verifier;
3. confirmación de que no se ha ejecutado ningún comando `supabase` contra el repo.

Con eso, y sólo con eso, se rellenan los campos `NOT_MEASURED` de §0.

### Prohibiciones que siguen vigentes durante la ejecución

- No `supabase db push`, `db reset`, `link`, ni migraciones enlazadas. **`supabase/.temp/project-ref` sigue apuntando a Production y no se toca en este gate.**
- No corregir a mano sobre la marcha, no borrar tablas, no resetear, no tocar el dominio **Notifications** (ni esquema, ni funciones, ni grants, ni productores).
- No pedir ni imprimir API keys. No hace falta ninguna clave nueva: esta ejecución es 100 % por el Dashboard.

---

## §5 · FASE 2–7 — Estado: `PENDING_OWNER_EXECUTION`

Ninguna de estas fases es ejecutable antes del Paso 1 de §4. No se declara ningún resultado.

| Fase | Qué medirá | Campo que produce | Estado |
|---|---|---|---|
| 2 | resultado del paquete | `EXECUTION_PACKET_RESULT` | `NOT_EXECUTED` |
| 3 | verifier | `VERIFIER_FAIL_COUNT` | `NOT_MEASURED` |
| 4 | censo por `relkind` | `QA_RELATIONS_BY_RELKIND`, `TABLE_EDITOR_VS_POSTGREST_DELTA_CAUSE` | `NOT_MEASURED` |
| 5 | ACL de las dos dinámicas | `ANON_EXECUTE_DYNAMIC_RPC` | `NOT_MEASURED` |
| 6 | ciclo de solicitudes | `QA_ART07_42702` | `NOT_MEASURED` |
| 7 | 9 dominios P0 | `*_PASS` | `NOT_MEASURED` |

**Fase 5, precondición ya conocida:** hoy las dos funciones no existen (404), así que `anon` tampoco puede ejecutarlas — pero eso **no** es la certificación que pide el gate, porque mide el estado *posterior* a la creación. Tras el paquete, el PASO 8b hace `revoke … from public, anon` y `grant … to authenticated, service_role`, y el PASO 9 aborta si `anon` conserva `EXECUTE`. La comprobación independiente por API, cuando toque, es una llamada con la clave **anon**:

```bash
POST https://lbabocnkvdxjuddbaarn.supabase.co/rest/v1/rpc/get_or_create_direct_conversation
   → esperado: 401/403 (permiso denegado)   ·   si devuelve 200: ANON_EXECUTE_DYNAMIC_RPC = ALLOWED (fallo)
```

**Fase 6, precondición ya conocida:** `private_requests` no existe (404), de modo que el `42702` **no puede reproducirse** antes de la ejecución. Eso no cierra nada: el riesgo de Production sigue `ART07_PRODUCTION_42702_RISK = OPEN` hasta probar el ciclo completo con sesiones reales.

---

## §6 — `FULL_PHOTO_BLUR_REVEAL_PASS = NO` (declarado, no medido)

El gate prohíbe confundir `PHOTO_RULES_PASS` con la certificación de blur/reveal. Aquí **ninguno de los dos** se ha medido, y además `PHOTO_BLUR_REVEAL_READY_FOR_FRONTEND_CERTIFICATION = NO` por una razón estructural, anterior a cualquier medición: el paquete P0 aporta **reglas** de foto (`photo.getRules`, ART03) y la relación de `profile_photo_versions`, pero el recorrido completo exige **subida de original → versión desenfocada → reveal → invalidación por bloqueo**, con ficheros reales en los buckets y las dos sesiones del par. Ese recorrido **no está dentro de este gate** (no hay fixtures de imágenes ni el gate de Safety/reveal encadenado). Se mantiene `NO`.

---

## §7 — C-06: no se falsea el cierre

El paquete **no instala el productor de Notifications sobre `private_requests`**: es explícito en su cabecera (`NOTIFICATIONS_DOMAIN_MUTATIONS = 0`) y el PASO 9 llega a **abortar** si detecta un trigger cuyo cuerpo mencione `notifications` sobre esa tabla.

Consecuencia, establecida en el preflight y **no** una medición de este gate: sin productor, una solicitud emite **0** avisos; nunca dos.

- `PRIVATE_REQUEST_NOTIFICATION_COUNT` = `NOT_MEASURABLE` (no hay solicitud posible: la tabla no existe).
- `C06_STATUS` = `PENDING_MEASUREMENT`; predicción estructural `0` ⇒ `C06_BLOCKED_MISSING_PRODUCER`.
- **No se declara `EXACTLY_ONE_NOTIFICATION = PASS`.** No se modifica el dominio Notifications en este gate.
- Blocker registrado por separado: *falta el productor de notificaciones de `private_requests`, que pertenece a su propio gate*.

---

## §8 — FASE 4: el 13 vs ~17 sigue `UNRESOLVED`

No hay medición nueva. Lo que sí está establecido:

- PostgREST expone **13** relaciones con `service_role` (que no está sujeto a RLS, así que un objeto oculto por políticas se vería igual).
- El ~17 del Table Editor es un **recuento humano aproximado**, de origen y alcance desconocidos (¿sólo `public`? ¿incluye `auth`/`storage`? ¿cuenta vistas?).
- **Por API no se puede distinguir tabla de vista**: esta versión de PostgREST devuelve las definiciones sin descripciones. Sólo el catálogo lo resuelve.
- Por tanto `TABLE_EDITOR_VS_POSTGREST_DELTA_CAUSE = UNRESOLVED` hasta que corra el **CENSO** del verifier, que es exactamente la pieza que se ha preparado para ello (`pg_class` por `relkind`).

Ningún objeto se elimina para "cuadrar" el número. Si el censo revela objetos `READ_ONLY` / `QA_SUPPORT` / `VERIFIER` / `HISTORICAL`, se reportan y se dejan intactos.

---

## §9 — Lo que este gate NO ha hecho

- **No se ha ejecutado SQL** — ni el paquete, ni el verifier, ni ninguno otro. Cero conexiones SQL.
- **No se ha tocado Production**: ningún comando contra `uvggszuvxdrdbaaedqyr`, y `supabase/.temp/project-ref` sigue como estaba.
- **No se ha modificado el QA**: 0 objetos creados, borrados o alterados (13 relaciones y 9 RPC, igual que al empezar).
- No se han modificado los dos artefactos congelados (SHA idéntico).
- No se ha tocado Notifications, OPIN, Esencias, Support, SEO, Firebase ni Mercado Pago.
- No se ha preparado ningún diferencial de Production.
- No se ha pedido ni impreso ninguna clave.

---

## §10 — Riesgos declarados de la ejecución pendiente

1. **Tamaño del buffer** (125 KB en una sola ejecución): mitigación en §4 Paso 1 (división por marcadores, preflight siempre primero).
2. **`set` de sesión**: si el owner ejecuta el preflight en una pestaña y los artifacts en otra, el interlock aborta — es el comportamiento buscado, pero conviene saber que es eso y no un fallo del paquete.
3. **`begin/commit` explícitos dentro de un batch**: el editor envía el buffer como una única consulta; los `BEGIN`/`COMMIT` internos son válidos y pueden emitir avisos de "transacción ya en curso". No alteran el resultado; cada bloque es autocontenido.
4. **Idempotencia**: reejecutar el paquete es seguro en los objetos que crea, pero **no** conviene hacerlo "por si acaso": si la primera ejecución abortó a medias, se reporta el error y se decide, no se reintenta a ciegas.
5. **Certificación funcional posterior**: las fases 6 y 7 necesitan **sesiones reales** (dos identidades) además del canal SQL. Ese arnés no se ha construido todavía; se construye y ejecuta cuando el paquete esté aplicado, para no entregar código no validado.

---

## §11 — Veredicto

```
V2_P0_EXISTING_QA_CERTIFICATION_BLOCKED
```

**Motivo único del bloqueo:** `OWNER_MANUAL_EXECUTION_PENDING`.

No es un fallo del paquete ni del verifier: los dos siguen congelados, con sus SHA verificados, y la ejecución es la que el propio gate previó como manual (`QA_SQL_EXECUTION_CHANNEL = UNAVAILABLE`). Lo que falta es el acto humano de ejecutarlos, y la medición que sólo puede existir después.

**Blockers adicionales detectados (independientes de la ejecución):**

1. `C06_BLOCKED_MISSING_PRODUCER` — el productor de notificaciones de `private_requests` pertenece a otro gate.
2. `ART07_PRODUCTION_42702_RISK = OPEN` — seguirá abierto aunque el QA no reproduzca el `42702`.

**Para desbloquear:** ejecutar el Paso 1 y el Paso 2 de §4 y devolver las tres cosas del Paso 3. Con eso se rellenan todos los campos `NOT_MEASURED` y se emite `V2_P0_EXISTING_QA_CERTIFIED` o el bloqueo con causa medida.

---

**Aquí me detengo. No se ha ejecutado SQL. No se prepara todavía el diferencial de Production.**
