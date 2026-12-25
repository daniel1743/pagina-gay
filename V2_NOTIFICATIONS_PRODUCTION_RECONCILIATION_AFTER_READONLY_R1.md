# V2 · NOTIFICACIONES · RECONCILIACIÓN DE PRODUCTION TRAS EL `READ_ONLY` · R1

**Gate:** `V2_NOTIFICATIONS_PRODUCTION_RECONCILIATION_AFTER_READONLY_R1`
**Modo:** `READ_ONLY_ANALYSIS / DIFFERENTIAL_FIX_DESIGN / NO_PRODUCTION_MUTATION`
**Destino medido por el owner:** **Production** `uvggszuvxdrdbaaedqyr`
**Fecha:** 2026-10-28

**Lo que este gate hace:** integra la evidencia de **P1 + P2 + P3** en un diff final
`QA_CERTIFIED` vs `PRODUCTION_CURRENT_MEASURED`, clasifica ese diff en cinco categorías y
diseña las opciones de corrección diferencial **sin ejecutar ni entregar SQL ejecutable**.

**Lo que este gate NO hace** (prohibiciones del owner, respetadas al pie de la letra):

> **NO** `DROP TABLE` · **NO** rename de tabla · **NO** replacement · **NO** `TRUNCATE` ·
> **NO** recreación limpia · **NO** copiar QA encima · **NO** alterar datos existentes ·
> **NO** ejecutar SQL.

Ningún artefacto `.sql` se crea en este gate. Ninguna sentencia se ha ejecutado contra QA ni
contra Production. Todo lo que sigue es catálogo ya medido, fuente ya leída y análisis.

---

## 0. Veredicto de estado (registro)

| id | estado | ¿se registra? |
|---|---|---|
| `PRODUCTION_USER_PREFERENCES_NAME_COLLISION_CONFIRMED` | la tabla existe con **otra forma** y el mismo nombre | **SÍ** — medido por P1 |
| `PRODUCTION_PREFERENCES_RUNTIME_BREAKAGE_CONFIRMED` | las funciones canónicas de preferencias **no pueden ejecutarse** | **SÍ** — medido por P1 |
| `PRODUCTION_NOTIFICATIONS_CORE_R6_PASS` | el núcleo de notificaciones pasa su verificador en Production | **SÍ** — medido por P3 |
| `PRODUCTION_FULLY_CERTIFIED` | certificación plena de Production | **NO** — y se declara explícitamente por qué (§3) |
| **estado combinado obligatorio** | **`PRODUCTION_NOTIFICATIONS_CORE_R6_PASS_WITH_CONFIRMED_PREFERENCES_RUNTIME_BREAKAGE`** | **SÍ** |

El estado combinado no es una fórmula diplomática: es literalmente cierto y no se puede colapsar
en ninguna de sus dos mitades. El núcleo pasa R6 con `failures = 0` **y** tres funciones canónicas
apuntan a una columna que no existe. Ambas cosas conviven porque R6 **no mira esa columna** (§3.1).

---

## 1. Evidencia del owner, registrada sin reinterpretar

### 1.1 P1 — `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` (`c5950b6e…`)

| campo | valor medido |
|---|---|
| `public.user_preferences` | **PRESENT** |
| forma real (8 columnas) | `user_id uuid`, `theme text`, `language text`, `hidden_from_discovery boolean`, `show_online_status boolean`, `allow_private_requests boolean`, `created_at timestamptz`, `updated_at timestamptz` |
| `preferences` | **ABSENT** |
| `notification_preferences_get()` / `notification_preferences_update(p_patch jsonb)` | existen, **ambas referencian `public.user_preferences.preferences`** |
| `funciones_que_referencian_preferences` | **2** |
| `runtime_breakage_expected` | **YES** |

### 1.2 P2 — `V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` **R1.1** (`c6d467c5…`)

| campo | valor medido |
|---|---|
| funciones canónicas presentes | **13 / 13** |
| estado de todas ellas | **PRESENT · SIGNATURE_MATCH** |
| `ABSENT` · `SIGNATURE_DIFFERS` · `NOT_IN_CANONICAL` · `OVERLOAD_IN_PRODUCTION` | **0** en cada categoría |
| recon histórico `11 / 13` | **`STALE / SUPERSEDED_BY_DIRECT_MEASUREMENT`** |
| artefacto vigente | **`c6d467c5b09d22caf09aee12204c0214a06303e8bc15c7d58f82f0bdfa9b3d65`** |
| artefacto superado | `075d1e703fb61d06dd5fa62bc9786fc1b646eebc8c5b6dcf236c426593d22a27` — **no usar** |

El `11 / 13` no era una discrepancia real: era un **defecto de comparación de firma** del
artefacto anterior, que trataba los *nombres* de parámetro como parte de la firma. Corregido en
R1.1 y medido. La medición directa sustituye al recon agregado.

### 1.3 P3 — R6 `9ebc20b7…` ejecutado en Production

| fila | valor |
|---|---|
| `checks_emitted` / `checks_expected` | **72 / 72** |
| `complete` | **YES · PASS** |
| `99_OVERALL · failures` | **0 · PASS** |
| `bloqueos fuera de productores` | **0** |
| `BLOCKED` legítimos | **2**: `opin_reply` (falta `opin_comments.parent_id`) y `essence_reply / like / repost` (faltan las tablas de esencias) |
| productores `PASS` | `opin_comment`, `opin_reaction`, `private_message`, `private_request_received`, `private_request_accepted`, `private_request_status`, y el resto |

**Asimetría QA ↔ Production que este gate registra y que nadie debe perder de vista:**

| | QA `lbabocnkvdxjuddbaarn` | Production `uvggszuvxdrdbaaedqyr` |
|---|---|---|
| filas `8_PRODUCERS` en `BLOCKED` | **7** (faltan `private_requests`, `opin_comments`, `opin_reactions`, tablas de esencias) | **2** |
| productores verificados de verdad | sólo los que tienen tabla fuente | **también** `private_request_received/accepted/status` |

Es decir: **Production ha sido verificado en filas que QA no pudo verificar**. El certificado de QA
no cubre esas filas, y el `R6 PASS` de Production no ha sido certificado por QA. Los dos entornos
tienen huecos en direcciones distintas; ninguno es superconjunto del otro.

---

## 2. Alcance de lo medido: qué demuestra cada pieza y qué no

| pieza | demuestra | **no** demuestra |
|---|---|---|
| P1 | forma de las 8 columnas; ausencia de `preferences`; que **las 2 funciones de preferencias** la nombran | que el **emisor** la nombre (§4.1); si las funciones se ejecutaron alguna vez |
| P2 (R1.1) | las 13 existen con **firma de tipos** correcta | nada del **cuerpo** salvo `definition_id` (`md5(prosrc)`), que no se interpretó allí |
| P3 (R6) | 72 comprobaciones estáticas de catálogo + `prosrc` | que las funciones **se ejecuten**; que los triggers **disparen**; que exista `user_preferences.preferences`; que la tabla `notifications` acepte un INSERT |

Dos límites concretos de R6 que gobiernan todo lo que sigue:

1. **R6 `9_PREFERENCES` no mira la columna `preferences`.** Comprueba presencia de tabla, de las dos
   funciones, su `EXECUTE` y el marcador `PREFERENCE_KEY_NOT_SUPPORTED_IN_P0` en `prosrc`. Por eso
   `PRODUCTION_NOTIFICATIONS_CORE_R6_PASS` y `PRODUCTION_PREFERENCES_RUNTIME_BREAKAGE_CONFIRMED`
   pueden ser verdad a la vez sin contradicción.
2. **R6 comprueba que los triggers *existen*, no que estén *habilitados*.** Sus aserciones son
   `exists (select 1 from pg_trigger where tgname = … and tgrelid = …)`; no consultan
   `tgenabled`. Un trigger con `tgenabled = 'D'` daría `PASS` igual. Esto se vuelve decisivo en §5.

---

## 3. Lo que «`QA_CERTIFIED`» significa hoy — y lo que no

`QA_CERTIFIED` (registrado el 2026-10-28, R6 `failures = 0` en QA) certifica:

- la **forma** del sustrato P0 en QA,
- los **cuerpos canónicos** que estén presentes y comprobables,
- el mecanismo de lectura y de emisión,
- y **nada de datos** (QA se certificó con 0 filas por diseño).

Y no certifica, en particular:

| no certificado | por qué |
|---|---|
| la columna `user_preferences.preferences` en QA | R6 no la mira (§2); la crea el sustrato A, pero nadie la comprobó |
| los 4 productores sin tabla fuente en QA | `BLOCKED` legitimo; su corrección es inverificable allí |
| `notifications_sync_read_state`, `notifications_produce_opin_comment`, `…_opin_reaction`, `…_private_request` | R6 no las comprueba por nombre |
| el **emisor leyendo `preferences`** | R6 comprueba marcadores textuales del emisor, no esa línea |
| cualquier cosa de Production | Production se midió **hoy** por primera vez (P1+P2+P3) |

Por eso: **`QA_CERTIFIED` ≠ `PRODUCTION_FULLY_CERTIFIED`**, y tampoco
`PRODUCTION_NOTIFICATIONS_CORE_R6_PASS` = `PRODUCTION_FULLY_CERTIFIED`. Production ha sido
*medida*, no *certificada*.

---

## 4. Hallazgo central: la colisión no es de nombres, es de **precondición**

### 4.1 El emisor también lee `preferences` — P1 contó 2, son 3

P1 midió `funciones_que_referencian_preferences = 2` porque su censo buscaba las dos funciones de
preferencias. Leyendo el cuerpo canónico certificado, **`notification_emit` también la lee**:

```
V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql:373-382
  -- Preferencia in-app por categoría (P0: sólo inApp).
  if p_category is not null and to_regclass('public.user_preferences') is not null then
    select up.preferences #>> array['notifications','categories',p_category,'inApp']
      into v_inapp
      from public.user_preferences up
     where up.user_id = p_user_id;
    if v_inapp = 'false' then
      return null;
    end if;
  end if;
```

La guarda es **de tabla**: `to_regclass('public.user_preferences') is not null`. En Production esa
guarda es **verdadera** (la tabla existe) y por tanto la sentencia se ejecuta… contra una tabla sin
`preferences`. Es la peor combinación posible:

| ¿existe la tabla? | comportamiento del emisor |
|---|---|
| no | se salta la lectura → **funciona** |
| sí, con `preferences` | funciona |
| **sí, sin `preferences`** | **`42703 undefined_column`** — y Production está exactamente aquí |

En PL/pgSQL el cuerpo no resuelve columnas al crearse; el error aparece en la **primera ejecución**
de esa sentencia. Coincide con lo ya escrito en el manifiesto para las dos funciones de
preferencias (§4.2 del manifiesto) y amplía su alcance: **no son dos funciones, son tres**.

### 4.2 Los productores no capturan excepciones → abortan la escritura de dominio

Los cinco productores (`notifications_produce_*`) y el emisor **no** tienen bloque
`exception when others`. Un fallo del emisor no degrada la notificación: **aborta la transacción**
del `INSERT` o `UPDATE` que disparó el trigger.

Cadena medida sobre fuente canónica y sobre los cuerpos vivos de Production:

| paso | `send_private_message` (V1, RPC de Supabase) |
|---|---|
| 1 | `insert into public.private_messages (…)` |
| 2 | trigger `notifications_private_message` (AFTER INSERT) → `notifications_produce_private_message()` |
| 3 | `perform public.notification_emit(… p_category := 'messages' …)` — categoría **no nula** |
| 4 | L374: guarda de tabla verdadera → `select up.preferences …` → **`42703`** |
| 5 | sin handler → error propagado → **el `INSERT` de `private_messages` se revierte** |
| 6 | el RPC devuelve error al cliente. **No se guarda el mensaje.** |

El mismo razonamiento aplica a `opin_comments` (`p_category := 'opin'`), `opin_reactions`
(`p_category := 'opin'`), `private_requests` (INSERT y cambio de estado).

### 4.3 El orden de los fallos importa — y no es el que parecía

`send_private_message` **también** inserta directo en `public.notifications` al final
(`R2_3_PRODUCTION_POSTSTATE.json`, cuerpo vivo, `oid 25788`):

```sql
insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
select cm.user_id, actor_id, 'private_message', 'Nuevo mensaje privado', …
```

Ese INSERT choca con la **guarda de escritor** (`notifications_writer_guard`, `BEFORE INSERT`), que
sólo deja escribir si `current_setting('chactivo.notification_emit', true) = 'on'`. Pero el trigger
del paso 2 dispara **antes**: el primer fallo observable es `42703`, no
`NOTIFICATION_WRITER_FORBIDDEN`. **Corolario de diseño:** arreglar sólo la columna **no** restaura
el RPC; mueve el fallo al siguiente eslabón (§6.2). Por eso el fix mínimo tiene dos piezas y una de
ellas es una decisión del owner, no una migración.

Los tres RPC afectados son exactamente los que en esta casa se clasificaron como `SERVER_PRODUCER`:

| RPC | inserta directo en `notifications` | ¿handler de excepción? |
|---|---|---|
| `send_private_message(9 args)` | sí, `oid 25788` | **no** |
| `send_private_request(2 args)` | sí, `oid 25791` | **no** |
| `respond_private_request(2 args)` | sí, `oid 25792` | **no** |

### 4.4 ¿Cuánto de esto está activo hoy? — la pregunta que decide la severidad

Todo lo anterior exige que **el trigger dispare**. Dos condiciones, ambas no medidas:

| condición | estado | cómo se mide (gate siguiente, `READ_ONLY`) |
|---|---|---|
| **C1** · los 7 triggers están `tgenabled` (no `'D'`) | **NO MEDIDO** — R6 sólo prueba existencia (§2) | `pg_trigger.tgenabled` de `notifications_writer_guard`, `notifications_read_state` y los 5 productores |
| **C2** · el V1 desplegado escribe por Supabase en esas tablas | **NO MEDIDO** — en el repo, `useSupabasePrivateChat = () => isSupabaseAuthEnabled()` (`src/services/socialService.js:40`) y `supabaseOpinService.js:348,364` insertan directo en `opin_reactions` / `opin_comments` | build desplegado / `VITE_AUTH_PROVIDER` de Production |

**Lectura de severidad, sin dramatizar y sin minimizar:**

- **C1 ∧ C2** → es una **caída de escritura** en Production: comentar, reaccionar en OPIN, enviar
  privados y responder invitaciones fallan con `column up.preferences does not exist`. Severidad
  máxima, decisión inmediata del owner.
- **C1 ∧ ¬C2** → la rotura es **latente**: los triggers están armados y estallarán en cuanto el
  tráfico use Supabase (p. ej. al encender V2). Sigue siendo bloqueante para V2.
- **¬C1** → el sustrato está inerte; la rotura es de **diseño**, no de producción, y el fix puede
  viajar dentro del paquete de promoción sin prisa artificial.

Este informe **no** elige entre los tres escenarios: los deja etiquetados y pide la medición.

---

## 5. Cómo cerrar la pregunta del emisor sin ejecutar nada

La duda que queda —«¿el `notification_emit` de Production contiene la lectura de `preferences`?»—
se resuelve **con datos que el owner ya tiene en pantalla**: la columna `definition_id` de P2 es
`md5(prosrc)`.

Fingerprints calculados y **validados** en un clúster PostgreSQL 17.11 desechable (ya destruido)
contra los cuerpos canónicos de `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql`:

| función | variante **LF** | long. | variante **CRLF** | long. |
|---|---|---|---|---|
| `notification_emit` | `b2eab7e10db02d38a9326282af48f722` | 3508 | `a2b3c8b145b7ee3054bb7dfc03664afc` | 3603 |
| `notification_preferences_get` | `0c312b6d123f1e6937db8621986827a3` | 856 | `e61974a42cb5eb25fc2f2cc474bfa4ec` | 880 |
| `notification_preferences_update` | `485db81d0dfc6f9a41016233b26e7016` | 2221 | `a997128792fe636b7d3b5ff81d864ca7` | 2275 |

`prosrc` guarda `'\n' + cuerpo + '\n'` entre los `$fn$` (longitud +2), y el transporte del fichero
decide LF o CRLF; por eso hay dos candidatos por función. El método se validó **en los dos
sentidos**: el candidato LF reproduce exactamente el `md5(prosrc)` almacenado por el clúster, y el
CRLF reproduce el que genera el mismo cuerpo transportado por Windows.

**Cómo se lee:**

| si el `definition_id` de P2 es… | conclusión |
|---|---|
| igual a un candidato de `notification_emit` | el cuerpo de Production **es el canónico certificado** ⇒ contiene `up.preferences` ⇒ **§4.2 queda probado sin ejecutar** |
| igual a un candidato de `…_get` / `…_update` | coincide con P1 y refuerza que el cuerpo instalado es el canónico |
| distinto de ambos | el cuerpo de Production **no** es el canónico ⇒ **no se concluye nada**: hay que leerlo con un `READ_ONLY` con guarda de destino antes de decidir |

No hace falta SQL nuevo para esto. Si el owner lo confirma, `funciones_que_referencian_preferences`
pasa de **2** (lo que ve el censo de P1) a **3** (lo que hay de verdad).

---

## 6. Diff final `QA_CERTIFIED` vs `PRODUCTION_CURRENT_MEASURED`

### 6.1 Categoría 1 — diferencias **inocuas / compatibles con legacy**

| id | objeto | QA | Production | por qué es inocua |
|---|---|---|---|---|
| D-01 | columnas extra en `notifications` | 18 | 20 (`read`, `notification_type`) | columnas **adicionales**; el emisor escribe una lista explícita que no las toca; `body`/`event`/`entity_*` son generadas de `message`/`type`/`resource_*` y siguen funcionando. **Límite:** si `read` fuese `NOT NULL` sin default, el INSERT del emisor fallaría por `23502`. **No medido** (§7 D4) |
| D-02 | policies sobre `notifications` | 1 | 1 (`notifications_owner_select`) | la «segunda policy» del recon antiguo era `user_preferences_own_all`, de otra tabla |
| D-03 | FK de `user_preferences` | → `public.profiles` | → **`auth.users`** | el código canónico no depende de la FK; la de `auth.users` es la raíz más fuerte en Supabase |
| D-04 | ACL de `user_preferences` | `authenticated` S,I,U,D; `anon` nada | `anon`/`authenticated`/`service_role` = `arwdDxtm` | con RLS activa y **sin policy para `anon`**, `anon` no ve filas: inerte en la práctica. **Nota de seguridad**: el grant existe; se estrecha cuando se retire V1, no ahora |
| D-05 | realtime | publicación de notificaciones | coincide | sin divergencia |
| D-06 | `locale`, `timezone` | presentes | **ausentes** | ninguna de las 13 funciones canónicas las lee. No bloquean. Decisión, no defecto (§9 D-33) |

### 6.2 Categoría 2 — diferencias que **deben conservarse**

| id | objeto | por qué no se toca |
|---|---|---|
| K-01 | las **8 columnas legacy** de `user_preferences`, con sus defaults | son la forma que V1 conoce; todas tienen default (medido), así que el INSERT del sustrato nuevo las rellena sin error. **No se renombran, no se dropean, no se copia QA encima** |
| K-02 | `CHECK user_preferences_theme_check`, PK `user_preferences_pkey`, FK a `auth.users` | invariantes vivas de V1; ningún cambio propuesto las necesita |
| K-03 | policy `user_preferences_own_all` | es la autoridad de fila de V1; el sustrato V2 no la necesita pero tampoco la estorba (las dos funciones son `SECURITY DEFINER` sobre `postgres`, dueño de la tabla) |
| K-04 | columnas `read` / `notification_type` de `notifications` | pueden tener lectores V1; retirarlas es una decisión aparte y no hace falta para nada de V2 |
| K-05 | los **3 RPC** `send_private_message` / `send_private_request` / `respond_private_request` | productores vivos de V1; tocarlos cambia comportamiento de V1 en un gate que no es de V1 |
| K-06 | **los datos** de `user_preferences` y de `notifications` | reales. Ninguna opción de §8 los lee, los reescribe ni los migra |
| K-07 | las 13 funciones y los 7 triggers | son ya la materialización no autorizada del sustrato; se reconcilian, no se recrean |

### 6.3 Categoría 3 — diferencias **bloqueantes**

| id | diferencia | evidencia | efecto |
|---|---|---|---|
| **B-01** | `user_preferences.preferences` **ausente** mientras **3** cuerpos canónicos la leen | P1 (2 funciones) + `ba9ed1e0…:373-382` (emisor) | `42703` en la primera ejecución de cada uno; **aborta** los writes de dominio que disparan triggers (§4.2) |
| **B-02** | la **guarda de escritor** prohibe el `INSERT` directo en `notifications` que hacen los 3 RPC V1 | `ba9ed1e0…:286-304`, `R2_3` (cuerpos vivos) | si B-01 se corrige sin tocar esto, el RPC falla con `NOTIFICATION_WRITER_FORBIDDEN`. **B-01 y B-02 son secuenciales, no alternativos** |
| **B-03** | el cliente V1 ya espera `preferences` | `src/services/supabaseProfileService.js:276-289` (`select('preferences')` + `upsert({preferences})`) | **preexistente al accidente**: contra la tabla medida, ese `select` da `42703` y `updateSupabasePreferences` lanza. Hoy V1 no puede guardar `theme`, `quickPhrases` ni `pushInterests` por esta vía |

**B-03 merece énfasis propio:** no lo causó el accidente. El sustrato canónico nunca se aplicó a
Production, así que esa consulta **nunca pudo funcionar** allí. Es un defecto V1↔V1-esquema que la
opción A repara de paso. (Verificar contra el bundle desplegado antes de declararlo incidente de
producto: el build en Production puede no corresponder a este árbol.)

### 6.4 Categoría 4 — diferencias que necesitan **decisión del owner**

| id | decisión | opciones |
|---|---|---|
| **D-30** | ¿el chat privado y OPIN de V1 por Supabase deben seguir funcionando durante la transición a V2? | (a) sí, con el fix completo · (b) no: se acepta la rotura y se retira la vía · (c) sólo lectura, se deshabilitan escrituras |
| **D-31** | ¿cómo conviven la guarda de escritor y los 3 RPC legacy? | (a) reescribir los 3 RPC para emitir por `notification_emit` · (b) guarda que sólo aplica a escrituras de **cliente** (`current_user` en `anon`/`authenticated`/`authenticator`) · (c) deshabilitar el trigger de guarda hasta retirar V1 |
| **D-32** | ¿cuál es la representación canónica de preferencias: `preferences jsonb` o columnas explícitas? | hoy se contradicen: el contrato V2 (`v2-integration/approved/src/contracts/capabilities.json:565,576,587`) dice **«user_preferences explicit columns»**; el sustrato certificado de notificaciones usa **jsonb** |
| **D-33** | ¿se adopta la superficie canónica completa (`locale`, `timezone`) en Production? | sí / no; ninguna función del P0 las usa |
| **D-34** | ¿qué sustrato gobierna `notificationPreferences.read/update`? | el contrato dice `profile_private_settings.push_notifications (global switch only)`; el código certificado usa `user_preferences.preferences.notifications`. Dos sustratos nombrados en el mismo contrato |

**D-32 es la decisión de fondo.** Todo lo demás se ordena detrás de ella. Y no se puede resolver
«por conveniencia»: Production ya tiene las columnas explícitas, el contrato V2 las nombra, y el
sustrato certificado de notificaciones usa jsonb. Las tres fuentes son autoridad legítima en su
ámbito.

### 6.5 Categoría 5 — diferencias que exigen **mutación de Production**

Ninguna se ejecuta en este gate. Se listan para que el owner sepa qué costaría cada opción.

| id | mutación | forma | ¿toca datos? |
|---|---|---|---|
| M-01 | añadir `preferences jsonb not null default '{}'::jsonb` | DDL aditiva, metadatos en PG ≥ 11 | **no** |
| M-02 | reemplazar el cuerpo de `notifications_writer_guard` (sólo si D-31 = b) | 1 función | **no** |
| M-03 | reemplazar los cuerpos de los 3 RPC (sólo si D-31 = a) | 3 funciones de V1 | **no** (los cuerpos) |
| M-04 | `disable trigger notifications_writer_guard` (sólo si D-31 = c) | 1 trigger | **no** |
| M-05 | añadir `locale` / `timezone` (sólo si D-33 = sí) | DDL aditiva | **no** |
| M-06 | backfill de `preferences` desde `theme`/`language` | **UPDATE de filas** | **sí** — prohibido en este gate, y sólo tendría sentido si la UI V2 lee jsonb |

Ninguna mutación de la lista es `DROP`, rename, replacement, `TRUNCATE`, recreación ni copia
QA→Production.

---

## 7. Medición pendiente que ordena el trabajo (nada de esto se ejecuta aquí)

| id | pregunta | instrumento | por qué importa |
|---|---|---|---|
| **D1** | `tgenabled` de los 7 triggers | `READ_ONLY` sobre `pg_trigger` | decide si la rotura es **caída** o **latente** (§4.4) |
| **D2** | backend del V1 desplegado (`VITE_AUTH_PROVIDER`) | inspección del build / configuración de Production | decide si esas escrituras existen hoy |
| **D3** | `definition_id` de las 3 funciones vs §5 | ya en la salida de P2 | prueba el cuerpo del emisor sin ejecutar |
| **D4** | nulabilidad y default de `read` / `notification_type` | `READ_ONLY` sobre `information_schema`/`pg_attribute` | único riesgo residual de D-01 para el INSERT del emisor |
| **D5** | filas en `user_preferences` y `notifications` | `READ_ONLY` con `count(*)` | dimensión del rollback; PR-4 sigue `NOT_INSPECTED` |

D2 y D3 son gratis (D3 ya está en pantalla). D1 y D4 son de catálogo. D5 es el único que toca
filas, aunque sólo las cuenta.

---

## 8. Opciones de corrección — matriz de nueve dimensiones

### 8.1 OPTION A — añadir `preferences jsonb` **preservando las 8 columnas legacy**

Añadir una columna nueva a la tabla existente. La tabla no se reemplaza, no se renombra, no se
vacía; las 8 columnas legacy y todos sus datos quedan exactamente como están.

| dimensión | evaluación |
|---|---|
| **riesgo de datos** | **ninguno**. DDL aditiva; con default no volátil no reescribe la tabla ni toca filas; los valores existentes no se leen ni se reescriben. El único riesgo residual **no es de esta opción**: si `read`/`notification_type` fuesen `NOT NULL` sin default, el INSERT del emisor fallaría igual (D4) |
| **compatibilidad V1** | **mejora**. (i) Los 3 RPC dejaban de abortar por B-01… hasta llegar a B-02. (ii) `updateSupabasePreferences` (B-03) **empieza a funcionar**: es la única opción que repara un defecto preexistente. (iii) Las columnas legacy siguen ahí para cualquier lector antiguo |
| **compatibilidad V2** | **total con el código certificado**: `get`, `update` y `emit` quedan ejecutables sin tocar un cuerpo. En cambio **no** satisface literalmente el contrato `capabilities.json` («explicit columns») — eso es D-32, y queda como deuda de contrato, no como fallo |
| **impacto en RLS** | **ninguno**. La policy es de fila (`user_id = auth.uid()`); el grant es de tabla; no hay grants por columna que actualizar. Las 2 funciones son `SECURITY DEFINER` sobre `postgres` (dueño) ⇒ no dependen de la policy para escribir |
| **impacto en funciones existentes** | **cero cambios de cuerpo**. Ni las 13 canónicas ni los 3 RPC ni los triggers se reemplazan |
| **posibilidad de rollback** | alta *en DDL* (`drop column`), con una salvedad honesta: si ya hay filas con preferencias de notificación, el rollback las pierde. Reversible en forma, no en contenido |
| **complejidad** | **mínima**: una sentencia DDL, sin guardas de datos, sin crosswalk |
| **migración necesaria** | una migración aditiva, con precondición de que la columna no exista |
| **recomendación** | **SÍ — es la pieza 1 del fix mínimo** |

### 8.2 OPTION B — adaptar las funciones a una estructura compatible con la tabla existente

Interpretación operativa: reescribir `get`, `update` y `emit` para persistir las preferencias de
notificación en **columnas explícitas** (`notify_messages_inapp boolean`, …). Production no tiene
ningún contenedor jsonb, así que B **también exige DDL**; no es una alternativa a A, es «A con otro
nombre de columna y más código».

| dimensión | evaluación |
|---|---|
| **riesgo de datos** | bajo (columnas nuevas con default), pero la lectura pasa a ser **plural**: una columna por categoría, 7 categorías, y cada categoría futura es otra migración |
| **compatibilidad V1** | **empeora**: B no crea `preferences`, así que B-03 (`updateSupabasePreferences`) **sigue roto**. V1 queda igual o peor que hoy |
| **compatibilidad V2** | rompe la propiedad más valiosa del proyecto: los cuerpos de Production dejarían de ser **byte-idénticos** a los certificados en QA. El certificado de QA dejaría de aplicar a esas tres funciones, y habría que recertificar con otro verificador (R6 comprueba marcadores, no semántica: pasaría **sin** cubrir B) |
| **impacto en RLS** | ninguno (mismas columnas de la misma tabla) |
| **impacto en funciones existentes** | **3 cuerpos reescritos** + probablemente un 4.º (el productor que lea preferencias), y divergencia permanente con QA |
| **posibilidad de rollback** | DDL reversible; volver atrás exige **restaurar los cuerpos canónicos**, que hoy no están en Production |
| **complejidad** | alta: DDL + 3 cuerpos + recertificación + divergencia de entorno |
| **migración necesaria** | sí, y **no reutilizable** para QA (QA tiene jsonb, no columnas) |
| **recomendación** | **NO ahora**. Sólo tendría sentido si D-32 se resolviera a favor de «columnas explícitas»; en ese caso la decisión es de contrato y de ambas bases, no un parche de Production |

### 8.3 OPTION C — almacenamiento separado (tabla nueva) + cambio de funciones

Una tabla `notification_preferences` propia, y las funciones apuntando a ella.

| dimensión | evaluación |
|---|---|
| **riesgo de datos** | ninguno sobre datos existentes, pero **añade un tercer domicilio** de preferencias (legacy + jsonb canónico/test con `profile_private_settings`) |
| **compatibilidad V1** | **no repara nada**: B-03 sigue roto, y B-01 se «resuelve» sólo porque las funciones dejan de mirar `user_preferences` — el defecto se **oculta**, no se cierra: el día que alguien arregle el cliente V1, la columna sigue faltando |
| **compatibilidad V2** | exige reescribir `get`, `update`, **y** el bloque del emisor ⇒ 3 cuerpos divergentes de QA + una tabla que **no existe en ningún canónico** |
| **impacto en RLS** | **el mayor de las tres**: tabla nueva ⇒ RLS, policy, grants (`authenticated`), revisión de `anon`, y un objeto nuevo que certificar en los dos entornos |
| **impacto en funciones existentes** | 3 cuerpos + grants + policy; y R6 no la miraría (no la conoce) |
| **posibilidad de rollback** | la peor: `drop table` = pérdida de todas las preferencias de notificación escritas |
| **complejidad** | la más alta: DDL nueva + 3 cuerpos + policy + grants + hueco de verificación en ambos entornos |
| **migración necesaria** | sí, y **sin destino canónico**: no hay paquete de referencia que copiar |
| **recomendación** | **NO**. Es la opción que más objetos nuevos introduce y la que menos evidencia tiene a su favor |

### 8.4 Comparación directa

| | A | B | C |
|---|---|---|---|
| repara B-01 | **sí** | sí (por reescritura) | sí (por reescritura) |
| repara B-03 (cliente V1) | **sí** | no | no |
| conserva los cuerpos certificados | **sí** | no | no |
| objetos nuevos | 0 | 7 columnas | 1 tabla + policy + grants |
| DDL en Production | 1 columna | 7 columnas | tabla + policy + grants |
| rollback sin pérdida | mientras no haya filas | igual | peor |
| necesita recertificar QA | **no** | sí | sí |
| respeta el contrato V2 (`explicit columns`) | no lo cumple literalmente (D-32) | sí | no |
| respeta el sustrato certificado de notificaciones | **sí** | no | no |
| recomendación | **SÍ** | NO ahora | NO |

A gana en seis de las nueve dimensiones **por evidencia**, no por comodidad: es la única que no
reescribe un cuerpo certificado, la única que repara el defecto preexistente del cliente V1 y la que
menos objetos introduce. Su punto débil es real y se deja abierto: **contradice la letra del contrato
V2** (D-32). B y C son las opciones que cumplirían esa letra; ninguna de las dos lo hace sin
invalidar los cuerpos que QA certificó.

---

## 9. Decisiones que esperan al owner

| id | pregunta | por qué no la resuelvo yo |
|---|---|---|
| **D-30** | ¿el chat privado y OPIN V1 por Supabase deben funcionar durante la transición? | cambia el alcance del fix: sin V1, B-02 no es bloqueante y basta la columna |
| **D-31** | guarda de escritor vs 3 RPC legacy: ¿(a) reescribir los RPC, (b) guarda sólo para clientes, (c) deshabilitar la guarda? | (a) toca V1; (b) toca una función canónica y su invariante; (c) debilita una invariante V2. Las tres son legítimas; la elección es de producto y de riesgo |
| **D-32** | ¿`preferences jsonb` o columnas explícitas como representación canónica? | decide si A es definitiva o un puente. **Es la decisión raíz.** |
| **D-33** | ¿`locale` / `timezone` en Production? | no bloquean nada; es alcance |
| **D-34** | ¿qué sustrato gobierna `notificationPreferences.read/update`? | el contrato nombra dos; hay que elegir uno y corregir el otro |

**Recomendación sobre el orden:** D3 y D1 primero (gratis y de catálogo), porque pueden convertir
esto en una urgencia o en un trabajo planificado. Después D-30 y D-32. Sólo entonces se escribe el
paquete ejecutable.

---

## 10. Cambios registrados en el manifiesto

`V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` se actualiza en este gate (§1, §2, §3, §4/4.1/4.2,
§5.2, §6 y §8 de ese documento):

- **P1 ejecutado** en Production (`c5950b6e…`): colisión confirmada, `preferences` ausente,
  2 funciones censadas.
- **P2 R1.1 ejecutado** en Production (`c6d467c5…`): **13 / 13**, todas `SIGNATURE_MATCH`;
  el `11 / 13` histórico queda **`SUPERSEDED_BY_DIRECT_MEASUREMENT`**, sin borrar la fila.
- **P3 R6 ejecutado** en Production (`9ebc20b7…`): `failures = 0`, `complete YES/PASS`,
  **2 `BLOCKED` legítimos** (no 7: Production sí tiene las tablas fuente).
- **Rotura de preferencias confirmada** y **ampliada de 2 a 3 funciones** por lectura de fuente.
- **`QA_CERTIFIED` ≠ Production fully certified**; **no** se registra `PRODUCTION_FULLY_CERTIFIED`.
- Estado combinado: **`PRODUCTION_NOTIFICATIONS_CORE_R6_PASS_WITH_CONFIRMED_PREFERENCES_RUNTIME_BREAKAGE`**.
- **No hay promoción** en este gate; `promotion_state` de Production no cambia.

---

## 11. `RECOMMENDED_MINIMAL_DIFFERENTIAL_FIX`

> Diseño. **No** hay SQL ejecutable en este gate; el paquete se escribe en el gate siguiente, con
> guarda de destino, precondición e idempotencia.

**Pieza 1 — corregir B-01 (una columna, aditiva, sin tocar datos).**

Añadir a `public.user_preferences` de Production la columna `preferences` de tipo `jsonb`, no nula,
con default `'{}'::jsonb`. Con eso:

- las **tres** funciones canónicas que la leen (`notification_preferences_get`,
  `notification_preferences_update`, `notification_emit`) quedan ejecutables **sin cambiar un solo
  cuerpo**: la propiedad de promoción por byte-identidad se conserva;
- los 5 productores dejan de abortar sus writes de dominio;
- **y de paso se repara B-03**, un defecto de V1 anterior al accidente: el cliente vuelve a poder
  guardar `theme`, `quickPhrases` y `pushInterests`.

Precondición del paquete: la columna **no** debe existir (si existe, el paquete no hace nada y lo
declara). Postcondición: `preferences_present = YES`, las 8 columnas legacy intactas con sus
defaults, los datos sin cambios.

**Pieza 2 — lo que la pieza 1 NO arregla, y que hay que decidir antes de escribirla.**

Con la columna puesta, `send_private_message` avanza y falla en el eslabón siguiente: su
`INSERT` directo en `notifications` choca con `notifications_writer_guard`
(`NOTIFICATION_WRITER_FORBIDDEN`). **No es un defecto de la opción A**: es la colisión de diseño
entre la autoridad de escritura de V2 (sólo `notification_emit` escribe) y tres RPC de V1 que
escriben directo. Se resuelve con **D-31**, y mi recomendación razonada es la **(b)**: una guarda
que se aplica a las escrituras de **cliente** (`anon`/`authenticated`/`authenticator`) y no a los
productores `SECURITY DEFINER` del servidor. Es la de menor riesgo para V1 —no se toca ni un cuerpo
legacy— y la que menos debilita la invariante: lo que la guarda protege de verdad es que un cliente
no fabrique notificaciones, y eso se mantiene intacto. Su coste: cambia **un** cuerpo canónico
(el de la guarda) y crea divergencia con QA en esa función, que habría que recertificar aparte.
Las alternativas: **(a)** reescribir los 3 RPC es más limpio a largo plazo y más peligroso ahora
(cambia el comportamiento de V1 en producción); **(c)** deshabilitar el trigger es el parche más
rápido y el que deja la invariante sin efecto.

**Pieza 3 — lo que este fix NO hace, a propósito.**

- **No** toca las 8 columnas legacy, ni sus datos, ni la FK, ni el `CHECK`, ni la policy.
- **No** añade `locale`/`timezone` (D-33).
- **No** hace backfill: `preferences` arranca vacío y el `theme` legacy se queda donde está. La
  duplicidad `theme` (columna) vs `theme` (jsonb) es **D-32** y se cierra con la decisión, no con un
  UPDATE silencioso.
- **No** reemplaza la tabla, no la renombra, no vacía nada, no copia QA encima.
- **No** cambia `notifications`: sus 2 columnas extra se conservan (K-04).

**Pieza 4 — antes de ejecutar nada, tres mediciones.**

| orden | medición | decisión que desbloquea |
|---|---|---|
| 1 | D3 (§5): `definition_id` del emisor contra los fingerprints | prueba o refuta el alcance del emisor, sin SQL |
| 2 | D1 + D4: `tgenabled` de los 7 triggers y nulabilidad de `read`/`notification_type` | severidad real y riesgo residual del INSERT |
| 3 | D2: backend del V1 desplegado | urgencia: caída o latente |

Si D2 dice que V1 escribe por Supabase **y** D1 dice que los triggers están habilitados, la pieza 1
es un **parche de disponibilidad**, no una mejora: se ejecuta solo, hoy, y la pieza 2 se decide
después con la cabeza fría. Si D2 dice que no, las dos piezas viajan juntas en el paquete de
promoción.

**Lo que no recomiendo en ningún escenario:** reemplazar la tabla, renombrarla, copiar el sustrato
de QA encima, o tratar `QA_CERTIFIED` como si ya cubriera Production. Ya se sabe lo que pasa cuando
un paquete con destino equivocado llega a `COMMIT`: este gate existe por eso.

---

## 12. Veredicto

**`V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_DESIGN_READY`**

Estado combinado vigente de Production:
**`PRODUCTION_NOTIFICATIONS_CORE_R6_PASS_WITH_CONFIRMED_PREFERENCES_RUNTIME_BREAKAGE`**.

- Núcleo de notificaciones: **13/13** funciones presentes con firma correcta, R6 `failures = 0`,
  `complete = YES · PASS`, 2 `BLOCKED` legítimos.
- Rotura confirmada: la columna `user_preferences.preferences` **no existe** y **tres** cuerpos
  canónicos la leen; los productores no capturan excepciones, así que el fallo **aborta la
  escritura de dominio** que lo dispara.
- Segundo bloqueador independiente: la guarda de escritor frente a los 3 RPC de V1 — **decisión de
  diseño del owner (D-31)**, no defecto de una opción.
- Diff clasificado en cinco categorías; opciones A/B/C evaluadas en las nueve dimensiones pedidas;
  **A recomendada** por evidencia, con su contradicción de contrato (D-32) declarada y no barrida.
- **Sin SQL ejecutable**, sin mutación, sin promoción, sin rollback, sin corrección de Production.

**Siguiente gate, si el owner lo abre:** `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_PACKET_R2` —
tres mediciones `READ_ONLY` (§11 pieza 4) y, con su resultado y la decisión D-31, el paquete
ejecutable con guarda de destino.

**Después de entregar esto, el agente se detiene.**
