# V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_SEAL_R1

**Estado:** `READY` — artefacto sellado, **no ejecutado**.
**Fecha:** 2026-10-30
**Rol:** AGENTE 2 MORADO — SUPABASE / PRODUCTION PREFLIGHT GOVERNANCE
**Modo:** `READ_ONLY ARTIFACT PREPARATION ONLY`
**Target:** `PRODUCTION SUPABASE REF = uvggszuvxdrdbaaedqyr`

---

## 0. Qué hace este gate y qué no

Sella el preflight de **sólo lectura** que falta antes de construir cualquier candidato de identity
cutover. Cierra los huecos que el recon y el diseño dejaron en `UNKNOWN` porque no hay canal SQL de
Production: forma real de los índices, acción de las claves foráneas, estado de RLS, políticas,
grants, default ACL, triggers, firmas y huellas de funciones, publicación de Realtime, buckets y
políticas de Storage, y extensiones.

No ejecuta nada. No muta nada. No toca `approved/`. No toca Auth. No toca Storage. No cambia
entorno, Vercel ni despliegue. No imprime secretos.

La decisión del owner **O-01 = `PRESERVE_UNTOUCHED`** queda grabada en la cabecera del artefacto y se
respeta en el diseño: **el preflight no lee `auth.users`**. No cuenta, no identifica, no cruza. Las
cuatro cuentas preexistentes permanecen fuera del alcance del artefacto por construcción, no por
promesa.

---

## 1. Integridad del artefacto

| Campo | Valor |
|---|---|
| `PREFLIGHT_FILE` | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql` |
| `PREFLIGHT_SHA256` | `86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3` |
| Bytes | 23 957 |
| Líneas | 467 (LF, sin CRLF) |
| `TARGET_PROJECT_REF` | `uvggszuvxdrdbaaedqyr` |
| Sentencias de nivel superior | 21 — 17 `SELECT` + 1 `DO` (guard) + `BEGIN` + `SET TRANSACTION READ ONLY` + `ROLLBACK` |

El hash se calculó sobre el archivo exacto con dos herramientas independientes (`sha256sum` y
`Get-FileHash`) y coincide. **El archivo no se modifica después del sellado.** Si se modifica, el
hash cambia, se declara uno nuevo y la autorización anterior queda sin efecto.

---

## 2. Cobertura: los 12 requisitos, bloque por bloque

`CHECK_BLOCKS = 16`

| Requisito del gate | Bloque | Qué imprime |
|---|---|---|
| *(control)* prueba de target | `0` | 10 invariantes con `esperado`/`observado`/`coincide` |
| *(control)* aborto | `0b` | guard `DO`: aborta si falta un invariante o aparece un marcador de QA |
| 1. índices | `1` | `pg_index` + `pg_get_indexdef`, unicidad, validez, predicado |
| 2. FK + `ON DELETE` | `2` | catálogo con `confdeltype`/`confupdtype` traducidos a texto, columna por columna |
| 3. RLS activo | `3` | `relrowsecurity`, `relforcerowsecurity`, `relreplident` |
| 4. políticas | `4` | `pg_policies` de `public` y `storage`: roles, comando, `USING`, `WITH CHECK` |
| 5. grants | `5`, `6` | `aclexplode` sobre tablas/vistas/secuencias y sobre esquemas (`USAGE`/`CREATE`) |
| 6. default privileges / ACL | `7` | `pg_default_acl`, incluida la fila global (`defaclnamespace = 0`) |
| 7. triggers | `8` | `pg_trigger` no interno, `tgenabled`, `pg_get_triggerdef`; incluye `auth` |
| 8. firmas de funciones | `9` | firma canónica sin nombres + argumentos con nombres, `prosecdef`, `proconfig`, `proacl` |
| 9. huellas de cuerpo | `10` | `md5(prosrc)`, longitud y `md5(pg_get_functiondef())`, rotulados por separado |
| 10. Realtime | `11` | `pg_publication` y `pg_publication_tables` |
| 11. Storage | `12` | `storage.buckets` (sólo metadatos) + políticas de `storage` |
| 12. extensiones | `13` | `pg_extension` con versión y esquema |
| *(resumen)* conteos | `14` | tablas, funciones, políticas, RLS, buckets, triggers, tablas publicadas |

---

## 3. Los dos candados

### 3.1 Candado de sólo-lectura (duro, del servidor)

```
begin;
set transaction read only;
...
rollback;
```

`SET TRANSACTION READ ONLY` es la **primera** sentencia de la transacción. Cualquier escritura que se
colara en el archivo sería rechazada por el servidor antes de tocar nada, sin depender de auditoría
ni de buena voluntad. El cierre es `ROLLBACK` explícito.

Condición operativa: ejecutar en una **sesión nueva**. Si el cliente ya abrió una transacción y ya
corrió una sentencia, `SET TRANSACTION READ ONLY` avisa o falla. No se deben borrar esas líneas para
«que funcione»: son la garantía.

### 3.2 Candado de target (aborta antes de medir)

El artefacto **no puede demostrar el `project_ref` leyéndolo desde SQL sin exponer secretos**: el ref
no vive en ningún catálogo legible; sólo aparece dentro de claves y JWT, que este gate tiene prohibido
imprimir. En vez de fingir una comprobación imposible, se prueba la identidad por **invariantes
estructurales**, que es una prueba más fuerte para este uso: identifica el estado, no sólo la etiqueta.

Positivos exigidos (6): `public.advisor_sessions`, `public.tarot_cards`, `public.user_migration_map`,
`public.auth_identity_links`, las funciones `advisor_session_create` y `r25_safe_top_participants`, y el
bucket `user-media`.

Marcadores de QA que deben estar **ausentes** (3): `public.platform_settings`, `public.product_rules`,
`public.profile_photo_versions`.

Si falla cualquiera, `RAISE EXCEPTION` aborta la transacción y **no se mide ningún bloque**. El
mensaje nombra exactamente qué invariante faltó. Si el candidato ya se hubiera aplicado, el artefacto
se declara vencido y remite al verificador post-cutover en vez de reutilizarse.

---

## 4. Auditoría estática

### 4.1 Inventario de sentencias

Las 21 sentencias de nivel superior: `BEGIN`, `SET TRANSACTION READ ONLY`, `DO` (guard con
`RAISE` únicamente), 17 `SELECT` de catálogo y `ROLLBACK`. **Cero** sentencias de escritura, de
definición o de control de acceso.

### 4.2 Censo de palabras clave (distinguiendo comentario, dato e identificador)

| Keyword | Líneas | Dónde aparece | Naturaleza |
|---|---|---|---|
| `INSERT` | 1 | `pubinsert as publica_insert` | columna de `pg_publication` (dato) |
| `UPDATE` | 2 | `confupdtype as on_update`, `pubupdate` | catálogo / columna (dato) |
| `DELETE` | 3 | comentario «FOREIGN KEYS + ON DELETE», `confdeltype as on_delete`, `pubdelete` | comentario + catálogo |
| `CREATE` | 7 | `advisor_session_create`, `on_auth_user_created_profile`, `created_at`, comentario «USAGE / CREATE» | nombres de objeto + comentario |
| `TRUNCATE` | 1 | `pubtruncate as publica_truncate` | columna de catálogo (dato) |
| `GRANT` | 11 | títulos «GRANTS», `x.is_grantable`, `x.grantee` | comentario + columnas de catálogo |
| `EXECUTE` | 1 | cabecera `STATUS = READ_ONLY_NOT_EXECUTED` | texto de estado |
| `MERGE` · `ALTER` · `DROP` · `REVOKE` · `COMMENT` · `CALL` · `COPY` · `VACUUM` · `LOCK` | 0 | — | — |

Ninguna aparición es una sentencia ejecutable. La distinción no es una impresión: se comprobó
listando primero las líneas cuyo **primer token** es una palabra clave (sólo aparecen `begin`, `set
transaction read only`, `select`, `do`, `rollback`) y después buscando las palabras clave en cualquier
posición, que es donde salen los comentarios, alias y nombres de objeto.

### 4.3 Sin invocaciones de funciones de la aplicación

Cero coincidencias de `public.` / `auth.` / `storage.` seguidas de paréntesis. Las únicas funciones
invocadas son de catálogo o puras: `to_regclass`, `pg_get_indexdef`, `pg_get_constraintdef`,
`pg_get_triggerdef`, `pg_get_function_identity_arguments`, `pg_get_functiondef`, `aclexplode`,
`acldefault`, `md5`, `length`, `unnest`, `count`, `exists`, `coalesce`, `array_to_string`,
`array_length`. Ninguna escribe, ninguna es `SECURITY DEFINER` de la aplicación, ninguna envía avisos
(`pg_notify`).

### 4.4 Lo que no se imprime

`prosrc` nunca se imprime: sólo `md5` y longitud. Ninguna clave, ningún JWT, ningún token, ningún
password, ninguna fila de negocio, ninguna ruta de objeto de Storage.

---

## 5. Lo que este preflight no puede medir — y no se convierte en aprobado

La regla del gate es explícita: **UNKNOWN no es PASS**. Ningún bloque del artefacto emite «PASS»;
emiten lo observado. Quedan fuera, por diseño:

| Hueco | Por qué | Dónde se resuelve |
|---|---|---|
| Cuántas cuentas hay en `auth.users` (1 o 4) | O-01 prohíbe leerlas, identificarlas o contarlas desde el artefacto | panel de Auth, a mano, por el owner |
| Identidades legacy de Firebase | no es Postgres | recon de Firebase |
| `VITE_*`, Vercel, `callbackAllowlistConfigured` | no es Postgres | revisión de entorno |
| Contenido y rutas de Storage | prohibido (`must_not` de foto) | certificación de foto en QA |
| Estado de la recursión RLS del chat privado | el guard mide políticas, no profundidad de recursión | `PRIVATE_CHAT_RLS_HOTFIX_STATUS = AUTHORIZED_NOT_APPLIED`, sin cambios |
| Qué existe en `storage.objects` | fuera de alcance | — |

Un bloque que devuelve **cero filas** no significa «correcto»: significa «no hay nada que observar
ahí» y así se leerá en la entrega.

---

## 6. Ejecución, cuando el owner la autorice

1. Sesión **nueva** del editor SQL de Production (`uvggszuvxdrdbaaedqyr`).
2. Pegar el archivo **entero**, de una sola vez, sin recortar los candados.
3. Leer el bloque `0`: los diez `coincide` deben ser `SI`.
4. Si el guard aborta, no hay mediciones: quedarse con el mensaje y detenerse.
5. Si pasa, exportar los 16 bloques como están, sin resumirlos ni reescribirlos.
6. Cualquier diferencia contra el recon (31 tablas, 25 funciones, 1 bucket) se reporta como
   diferencia que hay que explicar, no como aprobación.

---

## 7. Frase de autorización (con hash)

Texto pensado para pegarse tal cual, con el hash del artefacto sellado:

> Autorizo la ejecución de `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql`, SHA-256
> `86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3`, en la sesión SQL de
> Production `uvggszuvxdrdbaaedqyr`. Es sólo lectura, no modifica datos ni usuarios, y no autoriza
> ninguna otra ejecución.

---

## 8. OUTPUT

```
GATE_ID                  = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_SEAL_R1
PREFLIGHT_FILE           = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql
PREFLIGHT_SHA256         = 86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3
TARGET_PROJECT_REF       = uvggszuvxdrdbaaedqyr
CHECK_BLOCKS             = 16
READ_ONLY_STATIC_AUDIT   = PASS
MUTATING_STATEMENTS      = 0
PRODUCTION_EXECUTED      = NO
QA_EXECUTED              = NO
AUTH_USERS_TOUCHED       = 0
O01_STATUS               = PRESERVE_UNTOUCHED
OWNER_DECISIONS_REMAINING = 0
APPROVED_TREE_CHANGED    = 0
PRODUCTION_MUTATIONS     = 0
DEPLOY                   = NO
NEXT_STEP                = OWNER_REVIEW_AND_EXPLICIT_EXECUTION_AUTHORIZATION
VEREDICTO                = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_SEAL_READY
STOP
```

`READ_ONLY_STATIC_AUDIT = PASS` aquí no contradice «UNKNOWN no es PASS»: certifica que el **archivo**
no contiene sentencias mutantes. No certifica nada sobre el estado de Production, que sigue sin medir
hasta que el owner autorice la ejecución.
