# V2 · PREFLIGHT FINAL ANTES DEL FIX DIFERENCIAL DE NOTIFICACIONES (R1)

| | |
|---|---|
| **Gate** | `V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_BEFORE_DIFFERENTIAL_FIX_R1` |
| **Modo** | `READ_ONLY / FINAL_PREFLIGHT / NO_PRODUCTION_MUTATION` |
| **Fecha** | 2026-10-28 |
| **Producción** | `uvggszuvxdrdbaaedqyr` — **no tocada**, ni una sentencia |
| **QA** | `lbabocnkvdxjuddbaarn` — **no tocada**, ni una sentencia |
| **Artefacto de medición** | `V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_R1.sql` |
| **SHA-256 del artefacto** | `3159194c7cb8a59120a91886214e1a717616811ace8005b426c21789f8118319` |
| **Veredicto** | **`V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_READY`** |

---

## 0. Qué hace y qué no hace este gate

Lo que este gate **sí** hizo:

1. Cerró **D2** con el artefacto desplegado real, no con código fuente teórico.
2. Cerró **D4** para las dos columnas pedidas (`read`, `notification_type`) con la forma de
   Production capturada, y **amplió** D4 a las columnas que los cuerpos canónicos necesitan.
3. Cerró la revisión de **D-31** contra los tres RPC legacy leyendo sus cuerpos desplegados,
   y **midió en un clúster desechable** el mecanismo que hace posible la guarda correcta.
4. Construyó y **validó** el artefacto `READ_ONLY` que cierra D1, D3 y D5 en Production con
   una sola ejecución.
5. Dejó el `FINAL_DIFFERENTIAL_FIX_SCOPE` **determinado para todas las ramas** de resultado,
   de modo que el paquete de ejecución no dependa de juicio improvisado.

Lo que este gate **no** hizo, por prohibición expresa del owner:

| Prohibición | Estado |
|---|---|
| Modificar Production | **no ejecutado** |
| Ejecutar funciones de negocio | **no ejecutado** |
| Ejecutar RPC legacy | **no ejecutado** |
| Insertar filas | **no ejecutado** |
| Actualizar filas | **no ejecutado** |
| Borrar filas | **no ejecutado** |
| Entregar SQL ejecutable del fix | **no entregado** — falta evidencia (D1/D3/D4/D5) |

La única ejecución de este gate fue contra **clústeres PostgreSQL 17.11 desechables** creados
en `%TEMP%`, con roles y tablas ficticias, y destruidos al terminar (verificado: sin restos).

---

## 1. El artefacto de medición

**`V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_R1.sql`** · 27.496 B · 548 líneas ·
SHA-256 `3159194c7cb8a59120a91886214e1a717616811ace8005b426c21789f8118319`

Es **un solo `SELECT`**. No escribe, no abre transacción de escritura, no invoca funciones de
negocio. Lee catálogo (`pg_trigger`, `pg_proc`, `pg_attribute`, `pg_class`, `pg_index`) y hace
exactamente **dos** `count(*)`. Devuelve 6 columnas —`ord`, `bloque`, `check_id`, `pregunta`,
`medido`, `clasificacion`— para que la salida se pueda pegar tal cual como evidencia.

**Cómo se ejecuta.** SQL Editor del proyecto **Production**. Antes de pegar, comprobar el
project-ref en la barra. La primera fila imprime `current_user` y `session_user` como
comprobación; **no puede** imprimir el project-ref porque en Supabase serverless
`current_database()` devuelve `postgres` en los dos proyectos. Si quieres garantía dura:

```sql
begin transaction read only;
-- pegar el SELECT
rollback;
```

**Trampas de este repo que el artefacto evita a propósito:**

| trampa | dónde rompería | cómo se evita |
|---|---|---|
| `'public'::regclass` / `from public` / `has_table_privilege('public', …)` de 2 args | `42P01 relation "public" does not exist` | sólo `to_regclass`, `to_regrole` y `has_table_privilege` de **3** argumentos con la relación cualificada |
| `pg_get_function_identity_arguments` mete los **nombres** de parámetro | falso negativo en el inventario de firmas | firma compuesta por tipos con `format_type` + `string_agg` sobre `unnest(proargtypes)` |
| `md5(prosrc)` identifica el **cuerpo**, no la firma | confundir dos funciones | se emite además el conteo por `proname` (sobrecargas) |
| asumir que un trigger existe porque el verificador R6 pasó | ver §3 | se mide `tgenabled` del catálogo, sin filtro |

**Validación del artefacto** (clúster desechable PG 17.11, cuatro escenarios):

| escenario | qué se comprobó | resultado |
|---|---|---|
| A · forma capturada de Production | 7 triggers ENABLED, `preferences` ausente, 3 huellas LF | `D1_ALL_7_ENABLED`, `K01_CONFIRMADO_ROTURA_VIGENTE`, `BODY_CANONICAL_MATCH_LF` |
| B · negativos | `DISABLED`, `TRIGGER_MISSING`, heredado presente, `NOT NULL` sin default | `D1_INCOMPLETE_SOME_TRIGGERS_NOT_ENABLED`, `LEGACY_NO_RETIRADO_EXIGE_REVISION`, `RIESGO_NOT_NULL_SIN_DEFAULT` |
| C · fix aplicado | columnas + `preferences` + índice único | `K01_CERRADO_YA_EXISTE`, `D4_SIN_RIESGO_NOT_NULL`, `PRESENTE` |
| D · D-31 | emisor ejecutable vs. revocado | `D31_EMISOR_ABIERTO_AL_CLIENTE_MAS_CONFLICTO_LEGACY` ↔ `D31_CONFLICTO_CONFIRMADO_EXIGE_DISENO` |

Las cuatro clasificaciones se observaron realmente; ninguna quedó sin probar.

---

## 2. Tabla de comprobaciones

`MEASURED_RESULT` distingue lo **medido** de lo **pendiente de medir en Production**. Un
`PENDING` no es un hueco del gate: es una fila que el owner cierra pegando el artefacto.

| CHECK_ID | QUESTION | MEASURED_RESULT | RISK | IMPACT_ON_FIX | STATUS |
|---|---|---|---|---|---|
| `C-00` | ¿sobre qué se midió? | Réplica local de la forma capturada en R2.3 + clúster desechable PG 17.11. Production no tocada | NULO | El artefacto queda listo; los valores reales los devuelve el owner | `CLOSED` |
| `D1-1` | ¿existe y está habilitado `notifications_read_state`? | Existencia **no medida** en Production. R6 sólo prueba existencia y su CTE no filtra `tgenabled` | ALTO | Si falta o está `DISABLED`, el primer fallo deja de ser `read_at` y cambia el diagnóstico | `PENDING_READ_ONLY_RUN` |
| `D1-2` | ¿… `notifications_writer_guard`? | idem | ALTO | Decide si D-31 ya está mordiendo hoy | `PENDING_READ_ONLY_RUN` |
| `D1-3` | ¿… `notifications_private_request_created`? | idem | MEDIO | Camino de invitación | `PENDING_READ_ONLY_RUN` |
| `D1-4` | ¿… `notifications_private_request_status`? | idem | MEDIO | Camino de aceptación | `PENDING_READ_ONLY_RUN` |
| `D1-5` | ¿… `notifications_private_message`? | idem | MEDIO | Camino de mensaje privado | `PENDING_READ_ONLY_RUN` |
| `D1-6` | ¿… `notifications_opin_comment`? | idem | MEDIO | Camino OPIN | `PENDING_READ_ONLY_RUN` |
| `D1-7` | ¿… `notifications_opin_reaction`? | idem | MEDIO | Camino OPIN | `PENDING_READ_ONLY_RUN` |
| `D1-8` | ¿sobrevive el trigger heredado `private_request_notification_state`? | **ausente** en la forma capturada; no medido en Production | MEDIO | Si existe, produce notificación duplicada y debe retirarse en el mismo paquete | `PENDING_READ_ONLY_RUN` |
| `D2-1` | ¿V1 escribe hoy por Supabase (chat privado / invitaciones)? | **NO.** `App-a60809f7.js` calcula `kc = "supabase" === String({}.VITE_AUTH_PROVIDER \|\| "firebase")` → `VITE_AUTH_PROVIDER` no está inyectado → `kc = false` → `isSupabaseAuthEnabled()` es constante **false** en el build desplegado | NULO hoy | La rotura es **latente**, no una caída en vivo. Sigue siendo bloqueante para el switch V1→V2 | **`CLOSED`** → `V1_SUPABASE_WRITE_PATH_INACTIVE` |
| `D2-2` | ¿V1 escribe OPIN por Supabase? | **NO**, y por dos candados: el mismo gate anterior **más** `isSupabaseOpinEnabled = () => false` como constante de fuente (`src/config/supabase.js`) | NULO | OPIN queda fuera del alcance del fix | **`CLOSED`** |
| `D2-3` | ¿la ACL permitiría ese camino si se enciende? | Grants legacy `arwdDxtm` a `anon` / `authenticated` en `notifications` y `user_preferences`; el paquete P0 §7 revoca INSERT/UPDATE/DELETE a `authenticated` (**B-04**) | ALTO | El paquete debe reconciliar ACL o V1 pierde «marcar leído» y «borrar» aunque el resto funcione | `PENDING_READ_ONLY_RUN` |
| `D3-1` | ¿el cuerpo instalado de `notification_emit` es el canónico? | Método validado en los dos sentidos (LF reproduce el `md5(prosrc)` almacenado por un clúster real). Valor real pendiente | ALTO | Si `DIFFERS`, **no se concluye nada** sobre la lectura de `preferences` y hay que abrir lectura del cuerpo antes de decidir | `PENDING_READ_ONLY_RUN` |
| `D3-2` | ¿… `notification_preferences_get`? | idem | BAJO | Refuerza que el cuerpo instalado es el canónico | `PENDING_READ_ONLY_RUN` |
| `D3-3` | ¿… `notification_preferences_update`? | idem | BAJO | idem | `PENDING_READ_ONLY_RUN` |
| `D3-4` | ¿hay sobrecargas que hagan ambigua la huella? | se emite `count(*)` por `proname` | BAJO | Evita comparar contra la sobrecarga equivocada | `PENDING_READ_ONLY_RUN` |
| `D4-1` | ¿`read` puede fallar por `NOT NULL` sin default? | **No**: `boolean`, `not_null = false`, `default = false` | NULO | No hay `23502` por `read` | **`CLOSED`** |
| `D4-2` | ¿… `notification_type`? | **No**: `text`, `not_null = false`, `default = 'system'::text` | NULO | No hay `23502` por `notification_type` | **`CLOSED`** |
| `D4-3` | ¿existen las columnas que los cuerpos canónicos necesitan? | En la forma capturada **faltan cuatro**: `read_at`, `category`, `intent`, `dedupe_key`. `read_at` la usa el trigger `notifications_read_state`; las otras tres, el `INSERT` del emisor | **MÁXIMO** | `preferences` sola **no** restaura el emisor; el paquete necesita además estas columnas **si la medición confirma que faltan** | `PENDING_READ_ONLY_RUN` |
| `D4-4` | ¿existe el índice único de `on conflict (user_id, type, dedupe_key)`? | **Ausente** en la forma capturada | ALTO | Sin él el emisor falla en el `ON CONFLICT` (`42P10`) | `PENDING_READ_ONLY_RUN` |
| `D5-1` | ¿cuántas filas tiene `public.notifications`? | Sólo `count(*)`. Pendiente | BAJO | Decide el guion de verificación posterior, no la forma del fix | `PENDING_READ_ONLY_RUN` |
| `D5-2` | ¿cuántas filas tiene `public.user_preferences`? | Sólo `count(*)`. Pendiente | BAJO | idem | `PENDING_READ_ONLY_RUN` |
| `D31-1` | ¿los RPC legacy insertan directo en `notifications`? | **Sí, los tres.** Medido en el DDL desplegado (`R2_3_PRODUCTION_POSTSTATE.json`) | ALTO | La guarda actual los bloquea | **`CLOSED`** |
| `D31-2` | ¿algún `exception when` los salva? | **No.** `send_private_message` y `respond_private_request` no tienen ninguno. `send_private_request` tiene un `exception when unique_violation` que cubre **sólo** el `INSERT` en `private_requests`; su `INSERT` en `notifications` está **fuera** | **MÁXIMO** | Un fallo de la notificación **aborta el envío entero**, no sólo la notificación | **`CLOSED`** |
| `D31-3` | ¿la guarda puede distinguir cliente de servidor? | **No.** Es `SECURITY DEFINER`: dentro de ella `current_user` **siempre** es el definer (`postgres`), venga el `INSERT` de un cliente o de un RPC. Sólo puede usar el GUC | ALTO | El mecanismo actual no puede cumplir D-31 sin tocar los cuerpos legacy | **`CLOSED`** |
| `D31-4` | ¿una guarda `SECURITY INVOKER` sí distingue? | **Sí, medido**: cliente directo → `current_user = app_client`; RPC `SECURITY DEFINER` del owner → `current_user = postgres` | NULO | Habilita el diseño recomendado sin tocar ni una línea de V1 | **`CLOSED`** |
| `D31-5` | ¿`authenticated` puede ejecutar `notification_emit`? | P0 §7 lo revoca de `public`/`anon`/`authenticated`; en Production no medido | ALTO (spam dirigido a cualquier usuario) | Se mide en el artefacto; si estuviera abierto, entra como pieza propia | `PENDING_READ_ONLY_RUN` |

---

## 3. D1 — estado real de los 7 triggers

### 3.1 Por qué R6 no cierra D1

El verificador de QA incluye este CTE:

```sql
trgs as (
  select t.tgrelid, t.tgname
    from pg_trigger t
   where not t.tgisinternal
     and t.tgrelid in (select oid from rels)
),
```

**No hay filtro por `tgenabled`.** Todo el verificador razona sobre *existencia*. Un
`PASS` de R6 convive perfectamente con siete triggers en `DISABLED`. Por eso el owner
escribió «No asumir que existencia = habilitación» — y por eso D1 se mide, no se deduce.

`tgenabled` tiene cuatro valores y sólo uno es «dispara normalmente»:

| `tgenabled` | significado | ¿dispara con tráfico normal? |
|---|---|---|
| `O` | origin — **ENABLED** | sí |
| `D` | **DISABLED** | no |
| `R` | REPLICA_ONLY | sólo con `session_replication_role = replica` |
| `A` | ALWAYS | sí, incluso en replica |

### 3.2 La matriz que decide el fix

La combinación de D1 con D4-3 es lo que determina el alcance:

| `notifications_read_state` | `read_at` | primer error al insertar en `notifications` | consecuencia |
|---|---|---|---|
| `ENABLED` | ausente | `42703 record "new" has no field "read_at"` | todo insert muere; ni el emisor ni los RPC llegan a nada |
| `ENABLED` | presente | ninguno por esta vía | pasa a la guarda |
| `DISABLED` / ausente | ausente | `42703 column "category" does not exist` (en el `INSERT` del emisor) | el fallo se mueve al emisor |
| `DISABLED` / ausente | presente | ninguno por esta vía | pasa a la guarda |

El orden de disparo **está medido**: con dos `BEFORE INSERT` llamados
`notifications_read_state` y `notifications_writer_guard`, PostgreSQL dispara primero
`read_state` (orden alfabético por nombre, misma temporización). Verificado en clúster
desechable: la salida fue `NOTICE: A_read_state` → `NOTICE: Z_writer_guard` → error. Y con
la columna ausente, el error observado fue exactamente
`record "new" has no field "read_at"`, no el de la guarda.

Esto importa para el diagnóstico: el owner no verá `NOTIFICATION_WRITER_FORBIDDEN` aunque
la guarda esté activa, porque **la columna ausente estalla antes**.

---

## 4. D2 — el camino Supabase de V1 en el build desplegado

### 4.1 La cadena de evidencia

Build desplegado en `https://chactivo.com/`:

```
/assets/index-6af59282.js        (14.685 B, loader; precarga firebase-vendor-8538b43a.js)
  └─ /assets/App-a60809f7.js     (1.911.487 B)
```

En `App-a60809f7.js`, desofuscado:

```js
const Mc = { VITE_ENABLE_SUPABASE: "true",
             VITE_SUPABASE_URL: "https://uvggszuvxdrdbaaedqyr.supabase.co",
             VITE_SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…" };

xc = "true" === String(Mc.VITE_ENABLE_SUPABASE).toLowerCase();          // true
kc = "supabase" === String({}.VITE_AUTH_PROVIDER || "firebase").trim().toLowerCase();  // false
Ec = () => !!Cc && !!jc.url && !!jc.anonKey && xc;                      // true
Tc = () => kc && Ec();                                                 // false  ← isSupabaseAuthEnabled
getAuthProvider: () => Tc() ? "supabase" : "firebase"                   // "firebase"
```

`{}.VITE_AUTH_PROVIDER` es `undefined` en el bundle. No es que falte el `.env`: el valor
**no está horneado en el artefacto**. `isSupabaseAuthEnabled()` no evalúa el entorno en
tiempo de ejecución; es una **constante de build**. Por eso:

> **`V1_SUPABASE_WRITE_PATH_INACTIVE`**

El cliente de Supabase **sí** se construye y queda armado (`Ec()` es `true`), pero **todos
los despachadores están cerrados** por `Tc()`: `socialService.js` (chat privado,
invitaciones, respuestas), `systemNotificationsService.js` (9 gates), las escrituras de
`user_preferences`. Firebase sigue siendo la autoridad de chat, privados, invitaciones,
OPIN y notificaciones en lo que se sirve hoy.

### 4.2 OPIN, con doble candado

Además del gate anterior, `src/config/supabase.js` fija:

```js
export const isSupabaseOpinEnabled = () => false;
```

con el comentario de que OPIN está anclado deliberadamente a Firebase (corpus Firestore de
~261 documentos). Aunque alguien hornease `VITE_AUTH_PROVIDER=supabase` y desplegase, OPIN
seguiría sin escribir en `opin_comments` / `opin_reactions` hasta cambiar código y
redesplegar.

### 4.3 El matiz que hay que dejar escrito

Que sea una constante de build significa dos cosas a la vez:

- **Hoy**: no hay caída en producción. La rotura es **latente**. Esto baja la urgencia, no
  la severidad del bloqueo para V2.
- **Mañana**: un despliegue con `VITE_AUTH_PROVIDER=supabase` enciende los tres RPC y todas
  las escrituras de una vez. El estado medido no es una garantía permanente; es el estado
  del artefacto desplegado hoy.

Y por eso `D2` **no** cierra el caso: cerrar D2 sólo dice que aún no duele. Lo que decide si
el fix es suficiente es la sección siguiente.

### 4.4 B-04 — un segundo bloqueador, independiente del de `preferences`

El paquete P0 §7 deja `notifications` así:

```sql
alter table public.notifications enable row level security;
create policy notifications_owner_select on public.notifications for select to authenticated using (user_id = auth.uid());
revoke all on table public.notifications from anon;
revoke all on table public.notifications from authenticated;
grant select on table public.notifications to authenticated;
grant select, insert, update, delete on table public.notifications to service_role;
revoke all on table public.notifications from public;
```

Con eso, `authenticated` se queda con **SELECT y nada más**. En consecuencia, en cuanto el
camino Supabase se encienda:

| código V1 | operación | resultado |
|---|---|---|
| `supabasePrivateChatService.js:559` | `.update({ is_read: true })` | `42501 permission denied` |
| `supabasePrivateChatService.js:564` | `.delete()` | `42501 permission denied` |
| `systemNotificationsService.js:406`, `:429` | `.update({ is_read: true })` | `42501 permission denied` |

Es un bloqueador **distinto** del de `preferences`: arreglar la columna no arregla esto.
Queda registrado como **B-04**, y entra en el alcance como pieza propia (ver §10).

---

## 5. D3 — la huella del cuerpo instalado

### 5.1 El método, y por qué el `+2`

`prosrc` guarda el texto **crudo entre los delimitadores** de la función, es decir
`'\n' + cuerpo + '\n'` (dos caracteres más que el cuerpo recortado). El transporte del
fichero decide LF o CRLF, y eso cambia el hash. Por eso hay **dos candidatos legítimos por
función**, y ninguno de los dos es «el bueno»: es el que el transporte produjo.

Extracción validada contra el fichero canónico
(`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql`):

| función | variante **LF** | long. | variante **CRLF** | long. |
|---|---|---|---|---|
| `notification_emit` | `b2eab7e10db02d38a9326282af48f722` | 3508 | `a2b3c8b145b7ee3054bb7dfc03664afc` | 3603 |
| `notification_preferences_get` | `0c312b6d123f1e6937db8621986827a3` | 856 | `e61974a42cb5eb25fc2f2cc474bfa4ec` | 880 |
| `notification_preferences_update` | `485db81d0dfc6f9a41016233b26e7016` | 2221 | `a997128792fe636b7d3b5ff81d864ca7` | 2275 |

La diferencia de longitud 3508 → 3603 es exactamente 95 = número de saltos de línea, lo que
confirma que las dos variantes son el mismo texto con distinto EOL y no dos cuerpos
distintos.

### 5.2 Cómo se lee el resultado

| clasificación | qué significa | qué hace el fix |
|---|---|---|
| `BODY_CANONICAL_MATCH_LF` / `_CRLF` en el emisor → **`EMITTER_BODY_CANONICAL_MATCH`** | el emisor de Production **es** el certificado ⇒ contiene `up.preferences` ⇒ §4.2 del informe anterior queda probado sin ejecutar | el fix por `preferences` está justificado |
| `BODY_DIFFERS` en el emisor → **`EMITTER_BODY_DIFFERS`** | el cuerpo instalado **no** es el canónico | **no se concluye nada**: hay que abrir lectura del cuerpo antes de decidir. El fix no se emite |
| `FUNCION_AUSENTE` | el emisor no está instalado | cambia el problema: no hay emisor, hay que decidir si se instala |
| `SOBRECARGA_HUELLA_AMBIGUA` | más de una sobrecarga con ese nombre | la huella no identifica una función; se resuelve antes de comparar |

**No se cambia ningún cuerpo en este gate.** D3 es una medición, no una intervención.

---

## 6. D4 — las columnas

### 6.1 Lo pedido: cerrado

De la forma capturada de Production (`R2_3_PRODUCTION_POSTSTATE.json`), tabla
`public.notifications`, 13 columnas:

| columna | tipo | `not_null` | default | identity | generated | ¿riesgo `23502`? |
|---|---|---|---|---|---|---|
| `read` | `boolean` | **false** | `false` | — | — | **no** |
| `notification_type` | `text` | **false** | `'system'::text` | — | — | **no** |

El camino de inserción de V2 **no** puede fallar por `NOT NULL` sin default en ninguna de
las dos. D4, tal como está formulado, queda cerrado.

### 6.2 Lo que la medición destapó: D4 ampliado

La tabla tiene 13 columnas. Los cuerpos canónicos necesitan más:

| columna | quién la usa | ¿está en la forma capturada? |
|---|---|---|
| `read_at` | trigger `notifications_sync_read_state` (BEFORE INSERT OR UPDATE); `notifications_mark_read`; `notifications_mark_all_read`; `notifications_unread_count` | **no** |
| `category` | `INSERT` de `notification_emit` | **no** |
| `intent` | `INSERT` de `notification_emit` | **no** |
| `dedupe_key` | `INSERT` de `notification_emit` + `on conflict (user_id, type, dedupe_key)` | **no** |
| índice único `(user_id, type, dedupe_key)` | el `ON CONFLICT` del emisor | **no** |

Consecuencia directa, y es la conclusión más importante de este gate:

> **Añadir `preferences jsonb` no restaura el emisor en Production.** El emisor lee
> `preferences` y, tres líneas después, escribe `category`, `intent` y `dedupe_key`. Si esas
> columnas faltan, el fallo se mueve de `column up.preferences does not exist` a
> `column "category" does not exist`, y además el `ON CONFLICT` falla con `42P10` si no hay
> índice único.

Esto **no invalida** la decisión `ADD_JSONB_AS_TRANSITIONAL_BRIDGE`: la pieza 0 sigue siendo
necesaria. Lo que hace es demostrar que **no es suficiente**, y que el paquete de ejecución
necesita una segunda pieza condicionada a la medición.

### 6.3 Un matiz que hay que dejar escrito antes de autorizar nada

Si la medición de D4-3 confirma que faltan las cuatro columnas, la pregunta inevitable es
«¿y esto no reescribe una tabla con datos?». No, si se hace así:

```sql
alter table public.notifications add column preferences … ;
```

En PostgreSQL **11 o superior**, `ADD COLUMN` con default no nulo **no reescribe la tabla**:
el valor por defecto se guarda en el catálogo (`pg_attribute.atthasdef`) y las filas
existentes lo devuelven sin materializarlo. Es una operación de metadatos, con bloqueo
breve. Eso es precisamente lo que hace viable `preferences jsonb not null default '{}'::jsonb`
sin backfill destructivo y sin ventana de mantenimiento.

Dos excepciones que **sí** reescriben y que este alcance **excluye**: columnas `generated
always as … stored`, y defaults **volátiles** sobre tablas grandes en versiones antiguas. El
paquete no usa ni una ni otra.

---

## 7. D5 — conteos

Sólo dos números, sin contenido, sin IDs, sin usuarios: `count(*)` de
`public.notifications` y `count(*)` de `public.user_preferences`. Clasificación `EMPTY` /
`HAS_ROWS`.

Qué cambia y qué no:

- **No cambia la forma del fix** — el `ADD COLUMN … NOT NULL DEFAULT` es igual con 0 filas
  que con 100.000 (§6.3).
- **Sí cambia la verificación posterior**: con `EMPTY` basta un `select` de esquema; con
  `HAS_ROWS` el paquete de ejecución debe incluir un postcheck de lectura (no destructivo)
  que confirme que las filas existentes devuelven `'{}'` sin haber sido tocadas.
- **Sí cambia el relato de riesgo** si `user_preferences` está vacía: significa que el
  upsert de la API de preferencias nunca ha corrido en Production, lo que es coherente con
  `V1_SUPABASE_WRITE_PATH_INACTIVE`.

---

## 8. D-31 revisado contra los RPC legacy

### 8.1 Lo que hacen los cuerpos desplegados

Los tres insertan **directamente** en `notifications`, desde el cuerpo del propio RPC, sin
pasar por `notification_emit` y **sin poner la marca** `chactivo.notification_emit`:

```sql
-- send_private_message (extracto del cuerpo desplegado)
insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
select cm.user_id, actor_id, 'private_message', 'Nuevo mensaje privado',
  case when normalized_type = 'image' then 'Te enviaron una imagen.' else left(normalized_content, 500) end,
  'private_message', message_row.id, false
from public.conversation_members cm
where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id;
```

Y ninguno tiene un manejador que lo salve:

| RPC | `exception when` | ¿cubre el `INSERT` en `notifications`? | si el `INSERT` falla |
|---|---|---|---|
| `send_private_message` | **ninguno** | — | el RPC **entero** aborta: el mensaje no se envía |
| `send_private_request` | uno, `unique_violation` | **no** — cubre sólo el `INSERT` en `private_requests` | el RPC entero aborta: la invitación no se crea |
| `respond_private_request` | **ninguno** | — | el RPC entero aborta: la aceptación no se registra |

Esto es lo que hace que el conflicto de D-31 no sea cosmético. Un fallo de la notificación
**no degrada** la función; **la anula**. Y como los tres son `SECURITY DEFINER` propiedad de
`postgres`, la guarda tampoco los trata como «servidor»: los ve exactamente igual que a un
cliente.

### 8.2 El conflicto, medido

La guarda canónica es:

```sql
create or replace function public.notifications_writer_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $fn$
begin
  if current_setting('chactivo.notification_emit', true) is distinct from 'on' then
    raise exception 'NOTIFICATION_WRITER_FORBIDDEN' …
  end if;
  return new;
end $fn$;
```

Sólo `notification_emit` pone esa marca (`set_config(…, 'on', true)` justo antes del
`INSERT`). Los tres RPC legacy no la ponen. Por tanto, con la guarda habilitada:

> cualquier `INSERT` hecho por un RPC legacy → `NOTIFICATION_WRITER_FORBIDDEN` → el RPC
> aborta → el usuario no puede enviar el mensaje ni aceptar la invitación.

Y **no** se puede resolver pidiéndole al cliente que ponga la marca: `current_setting` lee
una variable de sesión que el cliente controla, así que aceptar la marca desde fuera sería
exactamente la puerta que D-31 prohíbe abrir.

### 8.3 El experimento que decide el diseño

`current_user` dentro de una función de trigger depende de si esa función es `SECURITY
DEFINER` o `SECURITY INVOKER`. Medido en clúster desechable PG 17.11, con una tabla, un rol
de cliente y un RPC `SECURITY DEFINER` propiedad de `postgres`:

| camino | guarda `SECURITY INVOKER` ve | guarda `SECURITY DEFINER` ve |
|---|---|---|
| cliente directo (`set role app_client`) | `current_user = app_client` | `current_user = postgres` |
| RPC `SECURITY DEFINER` de `postgres` | `current_user = postgres` | `current_user = postgres` |

Salida real del clúster:

```
A) cliente directo  → NOTICE: INVOKER guard: current_user=app_client session_user=postgres
                    → ERROR:  FORBIDDEN_INVOKER current_user=app_client
B) RPC definer      → NOTICE: INVOKER guard: current_user=postgres session_user=postgres
                    → NOTICE: DEFINER guard: current_user=postgres session_user=postgres
                    → trusted_insert (sin error)
```

Dos hechos, y el segundo es el que bloquea el diseño actual:

1. Una guarda `SECURITY INVOKER` **sí distingue** cliente de servidor.
2. Una guarda `SECURITY DEFINER` **no puede**: tanto el cliente como el RPC aparecen como
   `postgres`.

Por eso la guarda canónica se vio forzada a usar el GUC: era el único discriminante que le
quedaba. Y por eso el GUC, siendo el único, es también el que rompe D-31.

### 8.4 Diseño conceptual recomendado

**Mecanismo: la guarda pasa a `SECURITY INVOKER` y acepta la escritura cuando
`current_user` es el owner confiable (`postgres`), o cuando la marca está puesta.**

```text
BEFORE INSERT on public.notifications
  ├─ ¿current_user = <owner confiable>?        → permitir   (RPC SECURITY DEFINER, productores, emisor)
  ├─ ¿current_setting('chactivo.notification_emit') = 'on'? → permitir   (compatibilidad con el emisor actual)
  └─ en cualquier otro caso                    → raise NOTIFICATION_WRITER_FORBIDDEN
        (un INSERT de cliente llega aquí con current_user = authenticated)
```

Contra los tres requisitos del owner:

| requisito | cómo lo cumple |
|---|---|
| (a) bloquear escritura directa de cliente | el cliente PostgREST ejecuta como `authenticated`; `authenticated ≠ postgres` y no puede poner la marca ⇒ excepción. Y encima la ACL le quita el `INSERT` (§4.4) |
| (b) permitir RPC `SECURITY DEFINER` confiables | los tres legacy y los cinco productores son `SECURITY DEFINER` propiedad de `postgres`; dentro de ellos `current_user = postgres` ⇒ pasan **sin tocar ni una línea de sus cuerpos** |
| (c) no abrir una vía para que `authenticated` inserte directo | para llegar con `current_user = postgres` hay que estar **dentro** de una función `SECURITY DEFINER` del owner. `authenticated` no puede cambiar su `current_user` a `postgres`: no es miembro de ese rol, y `set role` requiere pertenencia |

**Por qué no la alternativa obvia.** La otra forma de cumplir (b) es hacer que los tres RPC
legacy pongan la marca con `set_config(…, true)` antes de su `INSERT`. Funciona, pero exige
`create or replace function` sobre **tres funciones de V1**, con cuerpos de 1.4 a 5.6 KB que
nadie ha ejercitado contra Supabase en producción. Cambiar V1 para arreglar V2 es
exactamente lo que `D-30` pide no hacer mientras `chactivo.com` sirva V1. Se documenta como
opción (3b) y **no** se recomienda.

**Granularidad, sin adornos.** `current_user = postgres` equivale a «dentro de una función
`SECURITY DEFINER` del owner». No distingue *cuál* función. Como el conjunto de funciones
del owner que insertan en `notifications` es hoy exactamente el conjunto confiable (emisor +
5 productores + 3 RPC), la granularidad alcanza. Si en el futuro alguien añade una función
`SECURITY DEFINER` del owner que inserte ahí, la guarda no la verá como intrusa — ese es el
límite del mecanismo y hay que decirlo, no esconderlo.

**Lo que este diseño no hace.** No toca `notification_emit`, no toca productores, no toca
los RPC legacy, no cambia la firma de nada, no abre `INSERT` a `authenticated`.

### 8.5 Lo que falta para poder entregar el SQL

`NO entregar todavía SQL ejecutable si falta alguna evidencia` — falta, y es esta:

1. **D1**: si la guarda no existe o está `DISABLED` en Production, la pieza de guarda no es
   un `create or replace` sino un `create or replace` + `create trigger`. Cambia el texto.
2. **D3**: si el emisor no es el canónico, la lectura de `preferences` no está probada y
   todo el razonamiento se apoya en arena.
3. **D4**: si las cuatro columnas **sí** existen (es decir, la ejecución accidental de P0 en
   Production llegó más lejos de lo que captura R2.3), el paquete se reduce a una pieza. Si
   **no** existen, hacen falta cuatro `ADD COLUMN` más el índice único.
4. **D31-5**: si `authenticated` puede ejecutar `notification_emit`, hay una cuarta pieza
   (revocar `EXECUTE`), porque el emisor permite dirigir una notificación a cualquier
   `user_id`.

Con esas cuatro respuestas el paquete queda determinado. Sin ellas sería adivinar.

---

## 9. Cierre explícito de D1–D5

| | pregunta del owner | estado | con qué se cierra |
|---|---|---|---|
| **D1** | nombre, tabla, `tgenabled`, función e interpretación de los 7 triggers | **CERRADO COMO PREGUNTA · ABIERTO COMO MEDICIÓN** | el artefacto, bloque `2_D1` (7 filas + extras). No se puede cerrar desde aquí: requiere una ejecución en Production, que este gate tiene prohibida |
| **D2** | ¿V1 escribe hoy por Supabase? | **CERRADO** → `V1_SUPABASE_WRITE_PATH_INACTIVE` | artefacto desplegado `App-a60809f7.js`: `kc` constante `false`; OPIN además anclado a Firebase por constante de fuente |
| **D3** | `definition_id` del emisor contra las huellas canónicas | **CERRADO COMO MÉTODO · ABIERTO COMO MEDICIÓN** | bloque `3_D3`, con LF y CRLF documentados como alternativas legítimas |
| **D4** | `read` y `notification_type`: ¿`NOT NULL` sin default? | **CERRADO** → ninguna de las dos puede dar `23502` | forma capturada de Production. Ampliado a las cuatro columnas que faltan, que queda pendiente |
| **D5** | `count(*)` de las dos tablas | **CERRADO COMO CONSULTA · ABIERTO COMO MEDICIÓN** | bloque `5_D5`, sólo conteos |

En una frase: **D2 y D4 están cerrados con evidencia; D1, D3 y D5 están cerrados como
instrumento y esperan una única ejecución de lectura en Production.** Ese es exactamente el
significado de `PREFLIGHT_READY`: el instrumento está listo y validado, y la decisión está
pre-especificada para todas las ramas.

---

## 10. `FINAL_DIFFERENTIAL_FIX_SCOPE`

Ninguna de estas piezas es SQL ejecutable todavía. Son el contenido que tendrá
`V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1` en el siguiente gate.

### Pieza 0 — autorizada por decisión, obligatoria

```sql
alter table public.user_preferences
  add column preferences jsonb not null default '{}'::jsonb;
```

Decisiones que la sostienen: `D-32 = JSONB_AS_TRANSITIONAL_COMPATIBILITY_BRIDGE` y
`ADD_JSONB_AS_TRANSITIONAL_BRIDGE`. Propiedades:

- **aditiva** — no `DROP`, no `rename`, no recreación, no copia de QA;
- **no toca las 8 columnas legacy** (`user_id`, `theme`, `language`, `hidden_from_discovery`,
  `show_online_status`, `allow_private_requests`, `created_at`, `updated_at`);
- **sin backfill destructivo** — el default es metadatos (§6.3);
- **no reemplaza la FK** a `auth.users` ni la policy `user_preferences_own_all`;
- **no es la representación final de V2** — el contrato V2 sigue definiendo columnas
  explícitas como modelo futuro; el jsonb es puente.

### Pieza 1 — condicionada a D4-3 (sólo si la medición dice que faltan)

```sql
alter table public.notifications add column if not exists read_at    timestamptz;
alter table public.notifications add column if not exists category   text;
alter table public.notifications add column if not exists intent     jsonb;
alter table public.notifications add column if not exists dedupe_key text;
-- más el índice único que el ON CONFLICT del emisor exige
```

Todas aditivas y nulas (o con default volátil no destructivo). No tocan las 13 columnas
existentes. `if not exists` mantiene el paquete idempotente y seguro si Production ya las
tiene por la ejecución accidental de P0.

### Pieza 2 — requiere autorización separada (no es aditiva sobre `user_preferences`)

Dos sub-piezas, ambas fuera de la autorización actual:

**2a · Guarda de escritor.** `create or replace function public.notifications_writer_guard()`
pasando a `SECURITY INVOKER` con el mecanismo de §8.4, y `create trigger … if not exists`
según lo que devuelva D1.

**2b · Reconciliación de ACL (B-04).** Hoy `authenticated` sólo tiene `SELECT`. V1 necesita
`UPDATE` y `DELETE` sobre **sus propias** filas para marcar leído y borrar. La forma que
respeta el espíritu de D-31 es:

- mantener `INSERT` **revocado** a `anon` y `authenticated` (ese es el invariante: toda
  notificación nace en el servidor);
- devolver `UPDATE` y `DELETE` a `authenticated` **con** policy que los limite a
  `user_id = auth.uid()`;
- no tocar la policy `notifications_owner_select` existente (se **añade** una de escritura,
  no se reemplaza).

Si el owner prefiere no devolver `DELETE`, hay que aceptar que «borrar notificación» deja de
funcionar en V1 al encender Supabase, y decirlo en el paquete.

### Pieza 3 — explícitamente fuera del alcance

| fuera | por qué |
|---|---|
| copiar el sustrato de QA a Production | prohibido por el owner, y la asimetría medida (QA 7 productores bloqueados vs Production 2) lo hace peligroso |
| tocar `notification_emit` o los productores | un fallo en ellos aborta la escritura de dominio: no se reescribe lo que no se ha podido ejercitar |
| tocar los tres RPC legacy | `D-30`: V1 debe seguir funcionando mientras `chactivo.com` sirva V1 |
| instalarlo todo de una vez | el owner pidió diferencial: primero la columna, después lo demás |
| `notifications_mark_read` / `_all_read` / `unread_count` | dependen de `read_at`; entran solas en la pieza 1 (son funciones ya instaladas) |

### Árbol de decisión del siguiente gate

```text
D3 = EMITTER_BODY_CANONICAL_MATCH ?
 ├─ NO  → detenerse. Abrir lectura del cuerpo del emisor. El alcance no se ejecuta.
 └─ SÍ  → seguir
      D4-3: ¿faltan read_at / category / intent / dedupe_key ?
       ├─ NO (ya existen) → el paquete es { pieza 0 } (+ 2a/2b si el owner autoriza)
       └─ SÍ              → el paquete es { pieza 0 + pieza 1 } (+ 2a/2b si el owner autoriza)
            D1: ¿la guarda está ENABLED ?
             ├─ SÍ → 2a es un create or replace de la función
             └─ NO → 2a es create or replace + create trigger
                  D31-5: ¿authenticated ejecuta notification_emit ?
                   ├─ SÍ → añadir revoke execute (pieza propia)
                   └─ NO → nada
```

### Invariantes que el paquete debe preservar

1. Ninguna sentencia `DROP`, `TRUNCATE`, `RENAME`, ni recreación de tabla.
2. Ninguna copia de objetos desde QA.
3. Ninguna alteración de datos existentes.
4. Ninguna modificación de las 8 columnas legacy de `user_preferences`.
5. Ninguna modificación de los RPC legacy mientras V1 sea la autoridad.
6. `INSERT` en `notifications` nunca concedido a `authenticated` ni a `anon`.
7. Todo el paquete idempotente (`if not exists`, `create or replace`, `if exists`).
8. Postcheck de lectura no destructivo al final, comparando la forma esperada contra
   `information_schema` y `pg_trigger`.

---

## 11. Veredicto

**`V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_READY`**

El instrumento está construido, validado en cuatro escenarios y registrado con SHA-256. Dos
de las cinco mediciones están cerradas con evidencia (D2, D4); las otras tres están cerradas
como consulta y esperan una única ejecución `READ_ONLY` en Production que este gate tiene
prohibida. El alcance del fix está determinado para **todas** las ramas de resultado, y las
tres piezas que no puede autorizar por sí mismo están separadas y etiquetadas como tales.

**Siguiente gate:** `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1`,
que requerirá **autorización separada del owner** antes de ejecución, y que sólo podrá
emitirse después de que el owner pegue el artefacto y devuelva la salida.

**Ninguna mutación en Production. Ninguna función de negocio ejecutada. Ningún RPC legacy
ejecutado. Cero filas insertadas, actualizadas o borradas.**
