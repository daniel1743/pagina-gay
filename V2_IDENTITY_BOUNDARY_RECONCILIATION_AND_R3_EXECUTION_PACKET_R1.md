# V2 · IDENTIDAD — RECONCILIACIÓN DE FRONTERA Y PAQUETE DE EJECUCIÓN R3 (R1)

```
GATE_ID     = V2_IDENTITY_BOUNDARY_RECONCILIATION_AND_R3_EXECUTION_PACKET_R1
AGENTE      = AGENTE 2 MORADO — SUPABASE / AUTH / PRODUCTION PREFLIGHT ARCHITECT
MODO        = READ_ONLY RECONCILIATION + EXECUTION PACKET PREPARATION
FECHA       = 2026-10-30
REPO        = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
INPUT       = V2_IDENTITY_CUTOVER_TECHNICAL_FEASIBILITY_AND_ROLLBACK_BOUNDARY_R1.md
R3          = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql
R3_SHA256   = 217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457
PRODUCTION  = uvggszuvxdrdbaaedqyr
```

**Lo que este gate hace:** reconcilia el orden real de las primeras escrituras con el
flujo del producto, corrige la frontera, clasifica con terminología exacta las operaciones
destructivas, mapea los 5 UNKNOWN a bloques concretos de R3 y deja listo el paquete de
ejecución read-only. **Lo que no hace:** no ejecuta R3, no lo modifica, no se conecta a
Production, no crea usuarios ni toca Firebase.

Categorías de evidencia, sin mezclarlas: `DEMONSTRATED` (leído en código o en artefacto),
`DEMONSTRATED_BY_SEMANTICS` (semántica de PostgreSQL/GoTrue, declarado como tal),
`NOT_DEMONSTRATED`, `NEEDS_EXPERIMENT`.

---

## A · RECONCILIACIÓN: el orden real de las primeras escrituras

Se leyeron los cuatro puntos que el brief manda usar. **El resultado corrige tres cosas del
informe anterior**, y una de ellas era una afirmación mía sobre A1 que ahora resulta falsa.

### A.1 · Secuencia técnica real

| Paso | Escritura | Objeto | Evidencia |
|---|---|---|---|
| **W0** | `auth.users` INSERT **+ `profiles` INSERT en la misma transacción** | identidad **y** fila de perfil | `202608270001_identity_profiles.sql:98-124,171` (trigger `after insert on auth.users`); `DEMONSTRATED_BY_SEMANTICS` para la atomicidad |
| **W1** | ninguna (clic de confirmación de correo) | — | `models.ts:35` (`stage: 'auth_confirmation'`) |
| **W2** | `onboarding.acceptPolicyAge` → INSERT/UPSERT del recibo | `onboarding_policy_receipts` (y, en el diseño legal posterior, `legal_acceptances`) | `contracts/ports.ts:24`; `incorporacion/index.tsx:84,95`; `ART05:67-77`; `V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql:198-235` |
| **W3** | `photo.beginUpload` → fila; `photo.upload` → objeto; `photo.activate` → `ready` | `profile_photo_versions` + `profile-original` | `ports.ts` (ops photo); `001_photo_versions_and_storage.sql:27-45,18-21` |
| **W4** | `onboarding.complete` | `onboarding_completions` (FK `photo_version_id not null`) | `incorporacion/index.tsx:115`; `ART05:84-86` |
| **W5** | `profile.updateOwn` (`displayName`, `bio`, `city`) | `profiles` UPDATE | `ProfileEditor.tsx:15-22`; `_app.tsx:54-56` (exige `eligible`); `EligibilityGate.tsx:57` |

El orden **W2 antes de W3** no es una suposición: la máquina de estados lo fija
(`stage: 'auth_confirmation' | 'age_policy' | 'photo' | …`, `models.ts:35`) y el cierre exige
foto (`ART05:84-86`, `photo_version_id not null`). W5 exige `eligible`, y `eligible` exige
W4 (`_app.tsx:54-56`).

### A.2 · Tres correcciones al informe anterior

**C-1 · El perfil no es una segunda etapa: nace con la identidad.** `S1 FIRST_SUPABASE_AUTH_USER`
y `S2 first profile write` **no son dos momentos**. El trigger `AFTER INSERT ON auth.users`
inserta en `profiles` dentro de la misma transacción del alta. Y lo que escribe es
**dato aportado por la persona**: el `displayName` viaja en `data: { display_name }`
(`supabase-auth-session.ts:399-422`) y queda en `auth.users.raw_user_meta_data`. Es decir:
**la identidad ya contiene el primer dato del usuario**. Esto no adelanta el rollback
destructivo, pero **sí adelanta la pérdida de datos**: restaurar una copia anterior a W0 no
pierde «una fila de perfil», pierde la cuenta y su nombre a la vez.

**C-2 · `bio` y `city` NO son columnas de A1: ya existen en Production.** Era una afirmación
mía, y la desmiente el artefacto que midió el esquema real:

```
ART05:20-24 — PRODUCTION_COMPATIBILITY
  profiles en Production medido: bio, city, comuna, display_name, username,
  age_range, is_guest, profile_visible PRESENTES;
  age, access_restricted, community_policy_*, age_rule_version AUSENTES.
```

A1 añade realmente `access_restricted`, `community_policy_accepted_at`,
`community_policy_version` y `age_rule_version` (`ART05:56-60`) — **cuatro columnas de
sistema**. La tabla §3.3 del candidato
(`CANDIDATE_DESIGN_R1.md:152`) lista `bio` y `city` como «column completion», y **está
equivocada** frente a esa medición. Consecuencia operativa, y es seria: **un reverso de A1
escrito literalmente desde esa tabla haría `DROP COLUMN bio` y `DROP COLUMN city` sobre
columnas de V1**. No destruiría datos de la ventana: destruiría **datos de V1**, que sigue
vivo. Se reporta como hazard, no se corrige aquí.

**C-3 · El paso de normas no tiene recibo y bloquea el cierre.** `NORMS_RECORDABLE = false`
(`incorporacion/index.tsx:28`) y **no existe operación** que lo registre en el contrato
(`ports.ts:23-25`: sólo `getState`, `acceptPolicyAge`, `complete`). La casilla se muestra
apagada a propósito. Si el servidor exige ese requisito, `canComplete` no llega nunca, y con
él **W4 y W5 quedan inalcanzables** aunque exista backend. Hoy el recibo legal que **sí**
existe es el de edad/política (W2); la aceptación de normas es un requisito **sin escritura**.

### A.3 · Las cinco fronteras

| Constante | Valor exacto | Por qué |
|---|---|---|
| `IDENTITY_NO_RETURN_BOUNDARY` | **`FIRST_SUPABASE_AUTH_USER` (`auth.users` INSERT, W0)** | La contraseña no viaja y el id no se re-crea. Es la hipótesis de NARANJA, confirmada. |
| `EARLIEST_DATA_LOSS_BOUNDARY` | **`FIRST_SUPABASE_AUTH_USER` (W0)** — no hay una etapa posterior de «primer dato» | El alta ya crea la fila de `profiles` y guarda el `display_name` en metadata, en la misma transacción (C-1). El primer dato del usuario **es** la identidad. |
| `LEGAL_RECEIPT_BOUNDARY` | **`FIRST_ONBOARDING_POLICY_RECEIPT` (W2)** | `onboarding_policy_receipts` se escribe antes de la foto. Es el primer objeto que prueba consentimiento. |
| `PHOTO_BOUNDARY` | **`FIRST_PROFILE_PHOTO_VERSION_ROW` (W3, beginUpload)** para metadatos; **`FIRST_STORAGE_OBJECT_WRITE` (W3, upload)** para bytes | Dos instantes distintos; el irreversible es el objeto: el original no tiene copia. |
| `PROFILE_WRITE_BOUNDARY` | **`FIRST_PROFILE_UPDATEOWN` (W5)** | `bio`/`city`/`displayName` editables sólo tras `eligible`. La columna de perfil creada en W0 se documenta aparte como `PROFILE_ROW_BOUNDARY = W0`. |

`MULTI_STAGE_BOUNDARY_RECONCILED = YES`. Los labels S1–S4 del informe anterior **no**
representaban el orden real: S2 (bio/city) no era una etapa posterior sino un error de
columna, y el perfil nacía en S1.

---

## B · MULTI-STAGE BOUNDARY — las cuatro irreversibilidades, separadas

No son una sola frontera. Son cuatro, y dos coinciden en el tiempo.

### B.1 · IDENTITY IRREVERSIBILITY

**EVENT** `FIRST_SUPABASE_AUTH_USER` (W0).
**WHAT_BECOMES_IRREVERSIBLE** La credencial y el identificador de la cuenta.
**WHY** La contraseña de Firebase nunca se copia (`PASSWORD_MIGRATION_FORBIDDEN`); el `sub` de
`auth.users` es la clave de todo lo demás (`profiles.id references auth.users`); y el correo
puede colisionar si se intenta recrear.
**ROLLBACK_STILL_ALLOWED** Todo rollback de frente, de dominio y de esquema **que no borre
filas**. Cambiar el despliegue no toca la cuenta.
**ROLLBACK_NOW_FORBIDDEN** Cualquier `DELETE` sobre `auth.users`, cualquier restauración de
copia anterior a W0, cualquier «limpieza» de usuarios del periodo.

### B.2 · DATA IRREVERSIBILITY

**EVENT** `FIRST_SUPABASE_AUTH_USER` (W0) — misma transacción que B.1.
**WHAT_BECOMES_IRREVERSIBLE** La fila de `profiles` (con su `username` generado) y el
`display_name` dentro de `raw_user_meta_data`.
**WHY** Un `DROP` de la fila de perfiles, o el borrado de la cuenta con cascada, no deja
nada que reconstruir: la fecha, el id y el texto son irrepetibles.
**ROLLBACK_STILL_ALLOWED** DDL aditivo, `REVOKE`, `DROP POLICY`, `CREATE OR REPLACE` de
funciones, desactivar triggers.
**ROLLBACK_NOW_FORBIDDEN** `DROP TABLE profiles`, `DROP COLUMN` sobre columnas de V1
(`bio`, `city`, `comuna`, `display_name`…), restauración de copia previa a W0.

### B.3 · LEGAL EVIDENCE IRREVERSIBILITY

**EVENT** `FIRST_ONBOARDING_POLICY_RECEIPT` (W2).
**WHAT_BECOMES_IRREVERSIBLE** La prueba de que esa persona atestiguó 18+ y aceptó la versión
de política vigente en ese momento.
**WHY** `accepted_at` es reloj del servidor y el `CHECK (age_attestation)` impide una fila
falsa (`ART05:67-77`). Borrarla no es «revertir un esquema»: es **quedarse sin defensa**
frente a una persona que alegue que nunca aceptó — o peor, que sí aceptó y no haya constancia.
**ROLLBACK_STILL_ALLOWED** Dejar la tabla en su sitio, vaciar funciones, retirar permisos.
**ROLLBACK_NOW_FORBIDDEN** `DROP TABLE onboarding_policy_receipts`,
`DROP COLUMN community_policy_accepted_at/_version`, `DELETE` de recibos, y **cualquier borrado
de la cuenta que arrastre el recibo en cascada** (`ART05:68`).

### B.4 · MEDIA IRREVERSIBILITY

**EVENT** `FIRST_STORAGE_OBJECT_WRITE` en `profile-original` (W3).
**WHAT_BECOMES_IRREVERSIBLE** Los bytes de la foto original. La fila empieza en
`beginUpload`; el byte no tiene sustituto.
**WHY** El bucket es privado y no hay copia ni procesador que regenere el original
(`blur-v1` es `PROPOSED_ONLY`, y el procesador no existe). Borrar el objeto no se puede
deshacer re-subiendo: no es el mismo byte ni la misma persona decidiéndolo.
**ROLLBACK_STILL_ALLOWED** Dejar filas y buckets en su sitio; retirar las funciones
`photo_*`; revocar permisos de escritura.
**ROLLBACK_NOW_FORBIDDEN** Borrar objetos, borrar los buckets `profile-original` /
`profile-blurred`, y el `DROP TABLE profile_photo_versions` (arrastra
`onboarding_completions` por FK, `ART05:84-86`).

**Nota que hace B.4 hoy teórica:** `profile_photo_versions` es **marcador exclusivo de QA**
en el guard de R3 (`R3:150-153`) y debe estar **ausente en Production**. Por tanto B.4 no
puede ocurrir antes de aplicar A6, y A6 está condicionado a `R-02`.

---

## C · LAS 7 OPERACIONES DESTRUCTIVAS — terminología exacta

Vocabulario del brief, aplicado sin laxitud:
`DESCRIBED_ONLY` · `PLANNED` · `SCRIPTED_LOCAL` · `EXECUTABLE_ARTIFACT` · `AUTHORIZED` · `APPLIED`.

**Hecho de partida:** no existe **ningún** artefacto A1–A8 como archivo. Hay la tabla de
diseño (`CANDIDATE_DESIGN_R1.md:145-159`) y artefactos **parciales** de otras fases (ART05,
borrador de foto, candidato legal QA). Ninguno de ellos es «el cutover», y **ninguno de sus
reversos** está escrito como archivo, salvo el del dominio reveal de QA, que es otra cosa.

### C.1 · Tabla

| # | ACTION | SOURCE | OPERATION | OBJECT | DATA_AT_RISK | STATUS | SAFE_BEFORE_BOUNDARY | SAFE_AFTER_BOUNDARY |
|---|---|---|---|---|---|---|---|---|
| 1 | Reverso de A3 | `ART05:33-34` (ROLBACK_SCOPE) | `DROP TABLE` | `public.onboarding_policy_receipts` | **Legal**: atestación 18+ y versión de política | `DESCRIBED_ONLY` | SÍ (vacía) | **NO** |
| 2 | Reverso de A3 | `ART05:33-34` | `DROP TABLE` | `public.onboarding_completions` | Cierre de incorporación y FK a la foto | `DESCRIBED_ONLY` | SÍ (vacía) | **NO** |
| 3 | Reverso de A6 | `CANDIDATE_DESIGN_R1.md:157` | `DROP TABLE` | `public.profile_photo_versions` | Filas de foto **y** cascada a completions/reveals | `DESCRIBED_ONLY` | SÍ (vacía) | **NO** |
| 4 | Reverso de A6 | `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1_ROLLBACK.sql:34-35` | `DROP TABLE` | `public.photo_reveal_requests` | Decisiones de consentimiento (grant/reject/revoke) | `SCRIPTED_LOCAL` *(es el rollback del dominio QA, no el reverso de A6)* | SÍ (vacía) | **NO** |
| 5 | Reverso de A6 | mismo archivo `:34` | `DROP TABLE` | `public.photo_reveal_events` | **Auditoría** de accesos al original (`read_original`) | `SCRIPTED_LOCAL` | SÍ (vacía) | **NO** |
| 6 | Reverso de A6 | `001_photo_versions_and_storage.sql:18-21` (creación); reverso no escrito | Storage API: borrar objetos y buckets | `profile-original`, `profile-blurred` | **Bytes** de la foto original, sin copia | `DESCRIBED_ONLY` | SÍ (vacíos) | **NO** |
| 7 | Reverso de A1 | `ART05:56-60` (creación); `ART05:33-34` (reverso) | `DROP COLUMN` | `profiles.access_restricted`, `community_policy_accepted_at`, `community_policy_version`, `age_rule_version` | **Estado legal**: cuándo y con qué versión se aceptó; y el flag de restricción | `DESCRIBED_ONLY` | SÍ | **NO** para las tres de política; el flag es sistema |

```
DESTRUCTIVE_ACTIONS_DESCRIBED  = 7
DESTRUCTIVE_ACTIONS_EXECUTABLE = 0
A1_A8_EXECUTABLE_ARTIFACTS     = 0
```

### C.2 · Dos hazards que la tabla de diseño esconde

**H-1 · Reverso literal de A1 destruye columnas de V1.** Si alguien escribe el reverso
leyendo `CANDIDATE_DESIGN_R1.md:152`, hará `DROP COLUMN bio` y `DROP COLUMN city`. Esas
columnas **existen en Production y son de V1** (A.2, C-2). No es un riesgo de la ventana:
es un riesgo del día 1. Se registra como
`LITERAL_REVERSE_EXTRA_HAZARDS = 2 (profiles.bio, profiles.city)`.

**H-2 · El recibo legal tiene dos diseños y ninguno está en Production.** ART05 define
`onboarding_policy_receipts` (una fila por usuario, UPSERT). El candidato legal QA define
además `legal_acceptances` (histórico con `superseded_at`) y su RPC **escribe las dos**
(`V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql:198-235`). Si ese diseño se adopta, la frontera
legal gana un octavo objeto destructivo (`legal_acceptances`) y el reverso se escribe **una
vez, para las dos**. Mientras no se elija, `LEGAL_RECEIPT_BOUNDARY` es un **evento** cierto
sobre un **objeto** ambiguo.

**H-3 · El `DROP TABLE profile_photo_versions` no es sólo su tabla.** `onboarding_completions`
tiene FK `photo_version_id → profile_photo_versions ON DELETE CASCADE` (`ART05:84-86`). Un
`DROP TABLE` sin `CASCADE` **falla**; con `CASCADE` **arrastra** el cierre de incorporación.
Las dos opciones son malas y el reverso diseñado no dice cuál usa.

---

## D · LOS 5 UNKNOWN — pregunta, fuente y mapeo a R3

| ID | QUESTION | WHY_UNKNOWN | SOURCE_NEEDED | R3_BLOCK | R3_OUTPUT_FIELD | R3_RESOLVES |
|---|---|---|---|---|---|---|
| **UNKNOWN-01** | Configuración real de GoTrue: ¿confirmación de correo obligatoria? ¿qué rama toma una colisión de correo (error o 200 obfuscado)? | Vive en la configuración del proyecto Auth, no en el catálogo SQL | Dashboard → Authentication → Providers/Settings; o Admin API `/auth/v1/admin/…` con clave privilegiada | — (R3 no toca configuración de Auth) | — | **NO** |
| **UNKNOWN-02** | ¿Existe y está activo el trigger de alta sobre `auth.users` en Production, y su cuerpo es el del repo? | El repo tiene la migración, pero Production ya desmintió al repo antes (`avatars`) | Catálogo de Production | **Bloque 8** (`8_TRIGGERS`, incluye `auth`), **9** y **10** | `trigger`, `estado` (`tgenabled`), `definicion`; `cuerpo_md5`, `cuerpo_caracteres` | **YES** (existencia y estado) / **PARTIAL** (equivalencia de cuerpo: el hash se compara, no se lee) |
| **UNKNOWN-03** | ¿Quién consume la lectura anónima de `profiles`? | Es código de cliente, no esquema; y el consumidor no está en este árbol | Bulto desplegado de V1 (análisis del JS servido) + logs de red | **Bloque 5** (`5_GRANTS_RELATIONS`) | `rol`, `privilegio`, `origen_acl` para `public.profiles` | **PARTIAL** (prueba la **superficie**; no identifica al consumidor) |
| **UNKNOWN-04** | Validez y caducidad de los refresh tokens en el proyecto | Configuración de Auth/JWT, no catálogo | Dashboard → Auth → Sessions/JWT; y una sesión real en QA | — | — | **NO** |
| **UNKNOWN-05** | ¿Existen en Production `private_requests` y las tablas de onboarding? | Sólo se conocen las migraciones del repo | Catálogo de Production | **Bloques 3, 5 y 14** (enumeran todas las relaciones de `public`) | `tabla`, `rls_activo`; `privilegio`; y el conteo `tablas_public` | **YES** (existencia de la relación) / **NO** (columnas — ver §E.2) |

---

## E · COBERTURA DE R3

### E.1 · Aritmética

```
IDENTITY_TECHNICAL_UNKNOWNS = 5
R3_FULLY_RESOLVES           = 2   (UNKNOWN-02 existencia/estado · UNKNOWN-05 relaciones)
R3_PARTIALLY_RESOLVES       = 1   (UNKNOWN-03 superficie, no consumidor)
R3_DOES_NOT_RESOLVE         = 2   (UNKNOWN-01 GoTrue · UNKNOWN-04 refresh tokens)
```

Los dos que R3 no resuelve **no son un defecto de R3**: son configuración de Auth y código
de cliente. Mecanismo futuro para cada uno:

- **UNKNOWN-01** → lectura del panel de Authentication (el owner lee, no decide) y, si hace
  falta evidencia ejecutable, un alta controlada **en QA** con un correo ya usado.
- **UNKNOWN-03** → descarga del bulto JS que sirve hoy el dominio y búsqueda de `.from('profiles')`
  / `profiles?select=`; confirma el consumidor sin tocar Production.
- **UNKNOWN-04** → panel de Authentication (expiración y reutilización de refresh tokens) y
  una sesión real en QA para medir la caducidad observada.

### E.2 · Hueco de cobertura que hay que decir en voz alta

**R3 no mide columnas.** `pg_attribute` aparece sólo en el bloque 2, para nombrar la columna
de una FK (`R3:214,217,239-240`). No hay bloque de `information_schema.columns` ni de
`pg_attribute` sobre las tablas. Por tanto:

```
R3_COVERAGE_GAP = COLUMNS_NOT_MEASURED
```

Consecuencia concreta: **la presencia o ausencia en Production de las 4 columnas de A1 no la
responde R3**. Que `bio`/`city` existan se sabe por `ART05:20-24` (medición anterior), no por
R3. Y no se puede confirmar por R3 ni el conjunto de columnas de `profiles` ni el de
`private_requests`. Esto **no** se arregla modificando R3 (prohibido en este gate): se
registra para un R4 futuro o para el verificador post-cutover.

---

## F · SEGURIDAD DE R3 — reconfirmada sin modificar el archivo

| Propiedad | Valor declarado | Verificación | Resultado |
|---|---|---|---|
| `R3_SHA256` | `217a3071…fb457` | `sha256sum` sobre el archivo (26 244 B, 501 líneas) | **COINCIDE** |
| `READ_ONLY_TRANSACTION` | YES | `begin;` en `:89`, `set transaction read only;` en `:93`, **antes de cualquier consulta** | **YES** |
| `MUTATING_STATEMENTS` | 0 | auditoría estática: comentarios y cadenas eliminados; `insert/update/delete/create/alter/drop/grant/revoke/truncate/comment/copy/vacuum/analyze` → **0 apariciones en código** | **0** |
| `AUTH_USERS_READ` | 0 | `auth.users` sólo aparece en comentarios; en código, bloque 8 lee `pg_trigger` sobre el esquema `auth`, no filas | **0** |
| `PROSRC_PRINTED` | 0 | `:400-401` emiten `md5(p.prosrc)` y `length(p.prosrc)`; nunca el texto | **0** |
| `ROLLBACK_FINAL` | YES | última sentencia del archivo, `:501` | **YES** |
| `TARGET_GUARD` | Producción + rechazo QA | bloque 0 (evidencia, 10 filas) y 0b (6 invariantes: `advisor_sessions`, `tarot_cards`, `user_migration_map`, `auth_identity_links`, par `advisor_session_create`/`r25_safe_top_participants`, bucket `user-media`; 3 marcadores: `platform_settings`, `product_rules`, `profile_photo_versions`) | **CONFORME** |
| `LOCAL_TESTS` | 8/8 | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3_SEAL.md:125-140` (PG 17.11 desechable) | **PASS** |

**Bloques que debe producir una ejecución correcta** (17 etiquetas, 0 y 0b incluidos):
`0_TARGET_PROOF`, `1_INDEXES`, `2_FOREIGN_KEYS`, `3_RLS_ENABLED`, `4_POLICIES`,
`5_GRANTS_RELATIONS`, `6_GRANTS_SCHEMAS`, `7_DEFAULT_PRIVILEGES`, `8_TRIGGERS`,
`9_FUNCTION_SIGNATURES`, `10_FUNCTION_FINGERPRINTS`, `11_PUBLICATIONS`,
`11_PUBLICATION_TABLES`, `12_STORAGE_BUCKETS`, `12_STORAGE_POLICIES`, `13_EXTENSIONS`,
`14_SUMMARY`. Si falta una etiqueta, **no es PASS: es instrumento incompleto**.

```
R3_READ_ONLY_CERTIFIED = YES
```

---

## G · MÉTODO EXACTO DE EJECUCIÓN FUTURA (no ejecutado)

### G.1 · Elección de herramienta

El brief prohíbe el copy/paste manual **si** existe forma de ejecutar el artefacto sellado
directamente. Existe: `psql` 17.11 está instalado en esta máquina. Por tanto:

- **PRIMARIO:** `psql -f` sobre una URI de **Session pooler** (IPv4) cuyo **usuario contiene el
  ref**, lo que demuestra el target en la propia cadena de conexión y ejecuta el archivo byte
  a byte, sin transcripción.
- **ALTERNATIVO** (sólo si no hay contraseña de base o no hay ruta al pooler): editor SQL de
  Production, sesión **nueva**, el archivo entero de una vez — es la nota de ejecución que ya
  trae el propio R3 (`:76-81`). No es preferible: se pierde la garantía de «mismo byte» y no
  hay prueba del ref en la cadena.

### G.2 · Procedimiento (7 pasos, en el terminal del owner)

```powershell
# 0 · Situarse en el repo
cd "C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat"

# 1 · PRUEBA DE HASH — abortar si no coincide
$h = (Get-FileHash -Algorithm SHA256 .\V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql).Hash.ToLower()
if ($h -ne '217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457') {
  throw "R3_HASH_MISMATCH: $h" }

# 2 · PRODUCCIÓN REF — la URI se copia del Dashboard → Connect → Session pooler.
#     El usuario DEBE ser postgres.uvggszuvxdrdbaaedqyr  (el ref va en el usuario).
$uri = 'postgresql://postgres.uvggszuvxdrdbaaedqyr@aws-0-<REGION>.pooler.supabase.com:5432/postgres'
if ($uri -notmatch 'postgres\.uvggszuvxdrdbaaedqyr@') { throw 'TARGET_REF_MISMATCH' }

# 3 · Contraseña: se pide interactivamente y NO se guarda en el historial ni en el repo
$env:PGPASSWORD = Read-Host -AsSecureString | ConvertFrom-SecureString -AsPlainText
$env:PGSSLMODE  = 'require'

# 4 · Ejecución — -X ignora .psqlrc, -ON_ERROR_STOP=1 corta al primer error
$stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
psql $uri -X -q -v ON_ERROR_STOP=1 -f .\V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql `
  2>&1 | Tee-Object -FilePath ".\R3_OUTPUT_$stamp.txt"

# 5 · Limpiar el secreto de la sesión
Remove-Item Env:PGPASSWORD
```

**Puntos que no son cosméticos:**

- `-v ON_ERROR_STOP=1` es obligatorio. Sin él, un `ERROR` en un bloque hace que los
  siguientes fallen en cascada con `current transaction is aborted`, y se podría confundir un
  instrumento roto con una medición vacía.
- `-X` evita que un `.psqlrc` local inyecte `\timing`, `\set` o peor.
- Session pooler (`:5432`), no transaction pooler (`:6543`): el archivo abre una transacción
  explícita que abarca todos los bloques y necesita una sesión, no una conexión prestada por
  transacción.
- La contraseña **nunca** entra en el repo, ni en el comando, ni en este documento.

### G.3 · Cómo se demuestra el target (tres pruebas independientes)

1. **La cadena de conexión:** el usuario `postgres.uvggszuvxdrdbaaedqyr` y el host del pooler
   salen del panel del proyecto `uvggszuvxdrdbaaedqyr`. Paso 2 aborta si no coinciden.
2. **El guard de R3:** bloque 0b, que aborta con `TARGET_PROOF_FAILED` si falta cualquiera de
   las 6 invariantes o si aparece cualquiera de los 3 marcadores de QA.
3. **Los conteos del bloque 14** contra el recon sellado: 31 tablas en `public`, 25 funciones,
   1 bucket (`user-media`). Una diferencia **no** se lee como aprobación: se documenta como
   UNKNOWN o como cambio de estado (`R3:479-482`).

### G.4 · Captura y destino

`R3_OUTPUT_<UTC>.txt` en la raíz del repo, junto al informe de interpretación que se escriba
después. El archivo de salida **no** se versiona como evidencia de Production sin redactar
(§H). La interpretación se publica como documento aparte, con el hash del archivo de salida.

```
R3_EXECUTION_COMMAND_READY = YES
```

---

## H · SEGURIDAD DE LA SALIDA

**R3 imprime, por diseño:** nombres de esquema, tabla, columna (sólo en FKs), índice, trigger y
su `tgenabled`, definición de trigger (`pg_get_triggerdef`), firmas de función, `md5` y longitud
de `prosrc`, políticas (`qual`/`with_check`), privilegios y rol, default ACL, publicación
Realtime, metadatos de bucket (nombre, `public`, límite, mime) — **sin objetos**, extensiones y
conteos.

**Reglas de redacción, obligatorias antes de adjuntar el TXT:**

| Patrón | Acción |
|---|---|
| `eyJ[A-Za-z0-9_-]{20,}` (JWT) | Redactar y marcar `JWT_FOUND` (no debería aparecer) |
| `service_role` / `anon` **como nombre de rol** | Se conserva: es estructura, no clave |
| `sbp_`, `sk_`, `Bearer `, `-----BEGIN` | Redactar y marcar `SECRET_SHAPE_FOUND` |
| Cuerpo de función (texto de `prosrc`) | **No debe existir**; si aparece, es fallo de instrumento: abortar |
| Filas de tablas de negocio | **No deben existir**; si aparecen, abortar |

Si aparece cualquiera de los dos últimos, el resultado **no se publica**: se informa como
`R3_OUTPUT_SECURITY_VIOLATION`.

---

## I · CONDICIONES DE ABORTO

| # | Condición | Señal observable | Acción |
|---|---|---|---|
| 1 | Hash distinto | paso 1 lanza `R3_HASH_MISMATCH` | Abortar antes de conectar |
| 2 | Ref distinto | paso 2 lanza `TARGET_REF_MISMATCH` | Abortar |
| 3 | Target no demostrado | `TARGET_PROOF_FAILED` con clases y motivos | Abortar. **No reinterpretar.** No «arreglar Production» |
| 4 | Marcadores de QA presentes | dentro de `QA_ONLY_MARKERS_PRESENT` | Abortar: ese no es Production |
| 5 | Mutación detectada | `cannot execute … in a read-only transaction` | Abortar y volver a verificar el hash: significa que el archivo cambió |
| 6 | Transacción no read-only | error en `set transaction read only` (sesión ya en transacción) | Abrir sesión nueva; si persiste, abortar |
| 7 | Error que interrumpe bloques | `ERROR` + etiqueta esperada ausente | `INSTRUMENT_FAILURE` — no es PASS ni FAIL del target |
| 8 | Formato inesperado | etiqueta fuera de las 17 conocidas, o bloques duplicados | Abortar y revisar canal |
| 9 | Violación de salida | JWT, secreto, cuerpo de función o filas | No publicar; informar la violación |

**Regla única que resume I:** un guard que falla **no autoriza** nada. Ni ejecutar, ni
inspeccionar, ni «completar» Production. El guard fallando sólo dice que el artefacto no
corresponde a este target.

---

## J · AUTORIZACIÓN DEL OWNER

Una sola autorización, una sola vez, con los valores exactos. **No se le pide decidir ningún
UNKNOWN.** No se le pide elegir herramienta: el paquete ya la eligió.

```
AUTORIZO V2 PRODUCTION IDENTITY READONLY PREFLIGHT R3

PROJECT_REF =
uvggszuvxdrdbaaedqyr

SQL_SHA256 =
217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457

MODE =
READ_ONLY

MUTATIONS_AUTHORIZED =
NONE

CAPTURE =
STRUCTURAL_PREFLIGHT_OUTPUT_ONLY
```

**La autorización no incluye:** migraciones, DDL, DML, cambios de Auth, cambios de Storage,
cambios de RLS, cambios de grants, deploy, ni el switch público. Tampoco incluye ejecutar
`a52_restore.sql` ni ningún otro script que aparezca en el repo con nombre parecido.

```
OWNER_AUTHORIZATION_PACKET_READY     = YES
OWNER_DECISIONS_REQUIRED_NOW         = 0
OWNER_EXECUTION_AUTHORIZATION_REQUIRED = YES
```

---

## K · MODEL C — sin cambios

```
MODEL_C_FEASIBILITY = REQUIRES_IMPLEMENTATION
```

No se pide aprobación del owner. Antes tiene que existir, y ninguna existe hoy:

1. **Estrategia de recuperación no destructiva** — un reverso que retire funciones y permisos
   y **no borre** tablas ni objetos (§B).
2. **Protección del rollback después de la frontera** — el candado de §12 del informe anterior.
3. **Garantía de persistencia** — la pieza `PERSISTENCE` de MODEL C, hoy 0/4.
4. **Búsqueda de recuperación y soporte** — el canal `S-01` y la operación
   `auth.requestRecovery`/`completeRecovery` sin cablear (`auth-ports.ts:11-14`).

No se diseña entero aquí, por indicación expresa del brief.

---

## L · MARCADOR DE NO RETORNO — diseño sin crear

Se mantiene: **`changeset_sha` no es producible** (`v2-integration/approved` tiene 0 archivos
en Git). Campos propuestos, todos verificables sin leer `auth.users`:

| Campo | Fuente | Verificable |
|---|---|---|
| `artifact_manifest_sha256` | manifiesto **ordenado por ruta** del árbol desplegado (no por hash) | SÍ |
| `route_manifest` | lista de rutas del build | SÍ |
| `deployment_id` | id del deployment del host (testigo secundario) | SÍ |
| `production_ref` | `uvggszuvxdrdbaaedqyr` | SÍ |
| `utc_timestamp` | reloj del servidor | SÍ |
| `rollback_safe_checkpoint` | último punto en que el reverso destructivo aún era inocuo | SÍ |
| `identity_count` | `profiles` con `created_at > ts`, **más** verificación cruzada por total de Admin API, declarando la diferencia | parcial |
| `owner_authorization_ref` | cita de la autorización de §J | SÍ |

`NO_RETURN_MARKER_IMPLEMENTATION = DESIGNED` (nada escrito, nada firmado, nada en Production).
No se crea en este gate.

---

## M · LÍMITES HONESTOS

1. **Ninguna de las escrituras de W2–W5 ocurre hoy**: las capacidades de onboarding, foto y
   perfil están `available: false` con `BACKEND_NOT_READY`
   (`capabilities.json`: `onboarding.*` = `NOT_IMPLEMENTED_YET`, `profile.updateOwn` =
   `AVAILABLE_AFTER_BOUNDED_FIX`). El orden está demostrado **por el contrato y la UI**, no por
   tráfico real.
2. **W0 tampoco ocurre en V2**: `auth.signUp` está `available: false`. Lo que hay es adaptador
   escrito bajo el gate de capacidades.
3. **La atomicidad de W0 es semántica**, no medida: no se ha visto el trigger actuar en
   Production. R3 dirá si existe y si está activo (UNKNOWN-02), no si el alta funciona.
4. **Dos diseños de recibo legal compiten** (H-2). Mientras no se elija, cualquier script de
   reverso legal es prematuro.
5. **R3 no mide columnas** (§E.2). Es el hueco más relevante para A1 y no se corrige aquí.

---

## OUTPUT

```
IDENTITY_NO_RETURN_BOUNDARY      = FIRST_SUPABASE_AUTH_USER
EARLIEST_DATA_LOSS_BOUNDARY      = FIRST_SUPABASE_AUTH_USER
LEGAL_RECEIPT_BOUNDARY           = FIRST_ONBOARDING_POLICY_RECEIPT
PHOTO_BOUNDARY                   = FIRST_STORAGE_OBJECT_WRITE (row: FIRST_PROFILE_PHOTO_VERSION_ROW)
PROFILE_WRITE_BOUNDARY           = FIRST_PROFILE_UPDATEOWN (row: FIRST_PROFILES_ROW_FOR_NEW_AUTH_USER)

MULTI_STAGE_BOUNDARY_RECONCILED  = YES
EARLIER_REPORT_CORRECTIONS       = 3   (profile row born at signup · bio/city already in Production · norms receipt unrecordable)

DESTRUCTIVE_ACTIONS_DESCRIBED    = 7
DESTRUCTIVE_ACTIONS_EXECUTABLE   = 0
A1_A8_EXECUTABLE_ARTIFACTS       = 0
LITERAL_REVERSE_EXTRA_HAZARDS    = 2   (profiles.bio, profiles.city — V1 columns)

IDENTITY_TECHNICAL_UNKNOWNS      = 5
R3_FULLY_RESOLVES                = 2   (UNKNOWN-02, UNKNOWN-05)
R3_PARTIALLY_RESOLVES            = 1   (UNKNOWN-03)
R3_DOES_NOT_RESOLVE              = 2   (UNKNOWN-01, UNKNOWN-04)
R3_COVERAGE_GAP                  = COLUMNS_NOT_MEASURED

R3_SHA256                        = 217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457
R3_READ_ONLY_CERTIFIED           = YES
R3_MUTATING_STATEMENTS           = 0
R3_AUTH_USERS_READ               = 0
R3_PROSRC_PRINTED                = 0
R3_ROLLBACK_FINAL                = YES
R3_TARGET_GUARD                  = PASS (6 invariantes + 3 marcadores)
R3_LOCAL_TESTS                   = 8/8 PASS

R3_EXECUTION_TOOL                = psql 17.11 (primary) / SQL Editor (fallback)
R3_EXECUTION_COMMAND_READY       = YES
TARGET_PROOF_METHODS             = 3 (URI contains ref · guard · block 14 counts)

OWNER_AUTHORIZATION_PACKET_READY      = YES
OWNER_DECISIONS_REQUIRED_NOW          = 0
OWNER_EXECUTION_AUTHORIZATION_REQUIRED = YES

MODEL_C_FEASIBILITY              = REQUIRES_IMPLEMENTATION
NO_RETURN_MARKER_IMPLEMENTATION  = DESIGNED

PUBLIC_SWITCH_BLOCKED            = YES
PHOTO_RUNTIME                    = PARTIAL (congelado)

CODE_CHANGED         = NO
APPROVED_CHANGED     = NO
SUPABASE_CHANGED     = NO
FIREBASE_CHANGED     = NO
PRODUCTION_CHANGED   = NO
SQL_REMOTE_EXECUTED  = NO
AUTH_USERS_CHANGED   = 0
STORAGE_CHANGED      = NO
DEPLOY               = NO

VEREDICTO:
V2_IDENTITY_BOUNDARY_RECONCILIATION_AND_R3_EXECUTION_PACKET_READY
```

**STOP.**
