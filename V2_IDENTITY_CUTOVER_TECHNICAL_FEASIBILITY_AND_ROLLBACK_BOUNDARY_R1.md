# V2 · IDENTIDAD — FACTIBILIDAD TÉCNICA DEL CORTE Y FRONTERA DE ROLLBACK (R1)

```
GATE_ID   = V2_IDENTITY_CUTOVER_TECHNICAL_FEASIBILITY_AND_ROLLBACK_BOUNDARY_R1
AGENTE    = AGENTE 2 MORADO — SUPABASE / AUTH / BACKEND ARCHITECT
MODO      = READ_ONLY + LOCAL TECHNICAL RECON
FECHA     = 2026-10-30
REPO      = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
INPUT     = V2_IDENTITY_CUTOVER_ROLLBACK_AND_NO_RETURN_DECISION_FRAMEWORK_R1.md
```

**Método.** Cada afirmación lleva `archivo:línea`. Cuatro categorías, y no se mezclan:

```
DEMONSTRATED              leído en el código o medido en un artefacto del repo
DEMONSTRATED_BY_SEMANTICS se deduce de semántica documentada de PostgreSQL/GoTrue,
                          sin ejecutarlo (declarado como tal, no como medición)
NOT_DEMONSTRATED          el artefacto dice una cosa y no hay código que la sostenga
NEEDS_EXPERIMENT          depende de un proyectos real y no se puede resolver offline
```

No se ejecutó SQL, ni se creó ningún usuario, ni se tocó Firebase, Supabase, Vercel ni
Production. R3 sigue sellado (`217a3071…`) y no se reabre. La foto queda congelada.

---

## §1 · El mapa real de identidad: hay tres árboles, no uno

Este es el primer hecho que ordena todo lo demás, y NARANJA no lo tenía separado.

| Árbol | Qué autentica | Selector de proveedor | Evidencia |
|---|---|---|---|
| **V1 legacy** (raíz del repo, `src/`) | Firebase **o** Supabase, según build | **SÍ**: `VITE_AUTH_PROVIDER` con default `firebase` | `src/config/authProvider.js:17-26`; `src/config/supabase.js:26-31`; `src/contexts/AuthContext.jsx:1484-1493` |
| **V2 canónico** (`v2-integration/approved/src/`) | Supabase, y sólo Supabase | **NO**: 0 lectores de `VITE_AUTH_PROVIDER`; `firebaseRuntime = NOT_NEEDED_V2` | grep en `approved/src` = 0 líneas; `src/contracts/capabilities.json` (`firebaseRuntime`, `UNSUPPORTED`) |
| **Production (build que sirve)** | Firebase | el default del legacy | `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json:67` (`supabaseAuthMounted: false`) |

**Corrección a A-4 del marco de NARANJA.** «V2 no tiene selector de proveedor» es cierto
para V2 y **falso para el árbol legacy**: `AuthProvider` elige entre tres ramas
(`AuthContext.jsx:1484-1493`) y `isSupabaseAuthEnabled()` (`supabase.js:138`) se activa con
`VITE_AUTH_PROVIDER=supabase` **y** Supabase configurado. Es un cambio de **build**, no de
variable en runtime — pero es un interruptor que existe, en el build que hoy sirve.

**Consecuencia:** existe un tercer build posible que ni el marco ni el candidato
consideraron: **V1 con `VITE_AUTH_PROVIDER=supabase`**. Autenticaría con Supabase, pero el
dominio de V1 está anclado a Firebase (`supabase.js:145-152`: OPIN vive en Firestore y usa
`auth.currentUser.uid`). Es un camino **parcial**, no una recuperación (§11).

**Dos flags muertos, medidos.** `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` y
`VITE_USE_SUPABASE_AUTH` **no tienen un solo lector** en ningún árbol: aparecen únicamente
como nombres esperados en `tests/backend-configuration-contract.test.js:20,27`. El `.env`
de la raíz los declara en `true` (`:42,:44`), lo que hace parecer que algo está encendido
cuando no hay código detrás. Un `.env` no es un interruptor.

---

## §2 · P1 — ¿Puede el árbol actual soportar Firebase + Supabase en una ventana?

```
COEXISTENCE_FEASIBILITY = REQUIRES_IMPLEMENTATION
```

**Lo que hoy no existe, pieza por pieza** (esto es lo que hay que construir, no lo que hay
que configurar):

| Pieza | Estado | Evidencia |
|---|---|---|
| SDK o cliente de Firebase en V2 | **0 archivos**; sólo `firebaseRuntime` como capacidad `NOT_NEEDED_V2` y `firebaseVariables: []` | `env -i` grep; `approve/src/contracts/environment-manifest.json:17` |
| Segundo adaptador de sesión | **No hay**: `attachAuthSessionPorts` cablea cuatro operaciones a **una** sesión | `src/v2/auth/auth-ports.ts:21-26` |
| Forma de sesión que distinga proveedor | **No hay campo**: `AuthSession` es `{status, ownProfileId, scopeRevision, onboarding}` | `src/contracts/models.ts:29-33` |
| Puente de identidad | **No hay** (lectores 0, escritores 0) | §3 |
| Pantalla que pregunte «¿con qué cuenta entras?» | **No hay**: un solo formulario | `src/routes/entrar.tsx`, `src/routes/crear-cuenta.tsx` |

**El punto que decide, y que no es una opinión de gobierno.** Toda operación V2 que toca el
backend resuelve el actor con un token de Supabase: el servidor de foto llama
`/auth/v1/user` con el bearer y usa el `id` devuelto
(`src/server/photo/handler.ts:225-232`). Una sesión de Firebase **no produce ese valor**.
Para que un usuario Firebase ejecute algo en V2 hay que **crear una identidad en
`auth.users`** y emitirle una sesión de Supabase por una vía privilegiada (admin
`generateLink`, OTP, o un endpoint propio que verifique el token de Firebase y acuñe un
JWT). Eso es exactamente un puente, y:

- **es construible** — no viola `PASSWORD_MIGRATION_FORBIDDEN` (la contraseña no viaja) ni
  exige equivalencia de identidad si el mapeo es explícito y auditable;
- **exige**: Firebase Admin SDK en servidor, escritura en `user_migration_map`, un endpoint
  de canje, un segundo adaptador en el cliente, y un servicio_role que hoy no existe en el
  runtime de V2 (`E5`, primera clave privilegiada);
- **choca** con la prohibición de convivencia del candidato, que es **decisión**, no
  hallazgo — el mismo razonamiento que NARANJA aplicó en `§D.1`.

**Pero el puente no arregla el problema que parece arreglar:** el usuario legacy seguiría
sin contraseña en Supabase y dependería de un canje en cada inicio de sesión, y V2 no tiene
flujo de canje. Es decir: se puede implementar convivencia, y **no sirve** para que las
cuentas existentes usen V2 con normalidad — que es la razón por la que se propuso.

`CURRENT_COEXISTENCE_IMPLEMENTED = NO`, `USEFUL_COEXISTENCE_UNDER_FROZEN_DECISIONS = NOT_VIABLE`.

---

## §3 · P2 — Auditoría del puente

| Objeto | LECTORES | ESCRITORES | Rutas | Funciones | Flags | Dead code |
|---|---|---|---|---|---|---|
| `public.user_migration_map` | **0** | **0** | 0 | 0 (`set_user_migration_map_updated_at` sólo trigger `updated_at`) | — | sí |
| `public.auth_identity_links` | **0** | **0** | 0 | 0 | — | sí |
| `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` | **0** | — | — | — | **1 mención en un test**, 0 lectores | sí |

```
CURRENT_BRIDGE_READERS = 0
CURRENT_BRIDGE_WRITERS = 0
```

**Hallazgo que confirma `CURRENT_BRIDGE_READERS = 0`** (se buscó en los dos árboles y en
`.output`): `grep -rn "user_migration_map|auth_identity_links" supabase supabase/migrations src v2-integration/approved/src`
→ **sólo DDL y comentarios**. `a52_restore.sql:86-88` concede `INSERT/UPDATE/DELETE` a
`anon`, `authenticated` y `service_role`, y `a52_restore.sql:115-118` `EXECUTE` sobre el
trigger a `anon` — pero RLS está activa sin ninguna política de cliente
(`202608270004_rls_storage_realtime.sql:127,194`), así que esos grants **no abren nada**:
son superficie latente, no un escritor. Se reporta exactamente porque es lo único que se
parece a un puente y **no lo es**.

---

## §4 · P3 — Compatibilidad de sesión

```
SESSION_COEXISTENCE = NOT_IMPLEMENTED
```

Cuatro respuestas técnicas exactas:

**1. ¿Puede sobrevivir una sesión Firebase mientras V2 usa Supabase?**
En V2 **no hay sesión Firebase que sobreviva, porque no hay sesión Firebase**: V2 nunca
lee, escribe ni consulta nada de Firebase. La sesión de Firebase del build V1 vive en el
origen de V1 (persistencia del SDK, `localStorage`/IndexedDB) y V2 **no la mira**. Es
ausencia segura, no conflicto.

**2. ¿Cómo distingue frontend/server el proveedor?**
**No lo distingue: hay un único proveedor.** No existe campo `provider` en `AuthSession`
(`models.ts:29-33`), no hay rama de código por proveedor, y el servidor identifica al actor
sólo por `auth/v1/user` (`handler.ts:225-232`). Si mañana conviven dos, todo lo que hoy
asume «un proveedor» habrá que revisarlo.

**3. ¿El logout afecta a uno o a ambos?**
A **uno**: `signOut` cierra la sesión local y llama `/auth/v1/logout`
(`supabase-auth-session.ts:424-436`). No hay llamada a Firebase. El botón está además
gateado por `auth.signOut` (`AppShell.tsx:46-69`).

**4. ¿Pueden los route guards confundir identidades? ¿Riesgo de asumir persona por email?**
**No, y por construcción.** El guard mira sólo `session.data.status` (`EligibilityGate.tsx:45-79`);
la identidad se compara por una tupla `[ownProfileId, status, scopeRevision, onboarding.photoVersion]`
(`runtime.tsx:98-103`) que, al cambiar, **bumpea el scope y descarta lo cargado**. El email
aparece únicamente como credencial en `signIn`/`signUp` (`auth-ports.ts:45-53`) y **nunca**
como clave de identidad; el servidor no compara correos.

**Lo que sí cambia si se implementa coexistencia:** el `scopeRevision` actual no tiene
espacio para «dos orígenes de la misma persona»; y la reanudación silenciosa (§D.3 de
NARANJA) **sí está implementada y demostrada**: `restore()` canjea el refresh token
guardado en el primer `auth.getState` (`supabase-auth-session.ts:286-313`) sin preguntar
nada al usuario. Es decir: la reanudación no es una hipótesis, es comportamiento medido en
código; lo que falta es la **política** (RT-ID-03).

---

## §5 · P4 — Colisión de correo

```
EMAIL_COLLISION_BEHAVIOR = PARTIAL
```

**Lo que hay, demostrado:**

- `mapAuthFailure` convierte `user_already_exists` / `email_exists` en `INVALID_INPUT`
  (`supabase-auth-session.ts:124`) — mismo código que un campo mal formado, sin revelar
  existencia.
- **Pero** si GoTrue responde 200 sin `access_token` (comportamiento anti-enumeración con
  confirmación activada), `signUp` devuelve `confirmationRequired: true`
  (`supabase-auth-session.ts:415-421`): el usuario ve «revisa tu correo» y **el correo no
  llega**. La colisión no se revela, pero tampoco se explica.
- Cuál de las dos ramas ocurre depende de la configuración del proyecto → `NEEDS_EXPERIMENT`.

**Lo que falta para el resultado de producto ya decidido** (mensaje genérico + soporte):

| Falta | Estado |
|---|---|
| Copy de la colisión, sin revelar existencia | existe la rama, **no** el copy diferenciado |
| Canal de soporte `S-01` | **no existe** (pendiente del owner) |
| Herramienta de soporte para preguntar «¿ya tenías cuenta?» sin leer `auth.users` | **no existe** |
| Forma de detectar la colisión **sin** contarla al usuario | requeriría consulta privilegiada; `O-01` prohíbe tocar las 4 cuentas, no prohibiría una consulta de existencia, pero hoy no hay endpoint |

**O-01 respetado:** nada de este diseño lee, escribe ni atribuye las 4 cuentas
preexistentes. `auth.users` → 0 lecturas en todo el artefacto R3 y 0 en el runtime V2.

---

## §6 · P5 — Inventario de un usuario creado durante la ventana

```
WINDOW_USER_ARTIFACTS_MAPPED = 9/9
```

| # | Artefacto | TABLE / STORAGE / CONTRACT | Persiste tras FRONTEND_ROLLBACK | Persiste tras DOMAIN_ROLLBACK | En riesgo con DATABASE_ROLLBACK | DELETE_CASCADE_RISK | Dependencia |
|---|---|---|---|---|---|---|---|
| 1 | **Identidad auth** | `auth.users` (gestionado por GoTrue; sin tabla pública propia) | SÍ | SÍ | **SÍ** — restaurar una copia previa la pierde | **SÍ**: es la raíz de la cascada → `profiles` → todo lo demás | GoTrue; `O-01` protege sólo las 4 preexistentes |
| 2 | **Profile** | `public.profiles` (tabla de V1; A1 añade `bio`, `city`, `access_restricted`, `age_rule_version`) | SÍ | SÍ | SÍ | **SÍ**: `id references auth.users on delete cascade` (`202608270001_identity_profiles.sql:8`) | A1 (columnas), A2 (bootstrap/trigger) |
| 3 | **Foto** | `public.profile_photo_versions` + objetos en `profile-original` / `profile-blurred` | SÍ (fila y objetos) | SÍ | **SÍ** (filas) y **SÍ** (objetos, sin copia) | **SÍ** por dos vías: `profile_id → profiles` cascade (`001_photo_versions_and_storage.sql:29`) y como **padre** de `onboarding_completions.photo_version_id` | A6, A7; productor `R-02` inexistente |
| 4 | **Onboarding** | `public.onboarding_completions` | SÍ | SÍ | SÍ | **SÍ**: `user_id → profiles` cascade y `photo_version_id → profile_photo_versions` cascade (`V2_P0_ART05_ONBOARDING_R1.sql:84-86`) | A3 + A5 |
| 5 | **Settings** | `public.user_preferences`, `public.profile_private_settings` (ambas de V1) | SÍ | SÍ | SÍ | SÍ | V1; ningún artefacto A |
| 6 | **Legal acceptance** | `public.onboarding_policy_receipts` | SÍ | SÍ | SÍ | **SÍ — el peor de todos**: `user_id → profiles on delete cascade` (`ART05:68`); borrar la cuenta destruye la prueba del consentimiento | A3 + A5 + versiones de A4 |
| 7 | **Actividad pública** | `opin_posts`, `opin_*`, `notifications` (V1) | SÍ | SÍ | SÍ | SÍ | **Fuera de A1–A8** (`CAN_FOLLOW_AFTER_IDENTITY_CUTOVER`): en la ventana del corte **no existen** salvo que el dominio se aplique antes |
| 8 | **Solicitudes privadas** | `public.private_requests` (V1: `202608270002:136`) | SÍ | SÍ | SÍ | SÍ (`requester_id`/`recipient_id` cascade) | Funciones `requests_*` = `CAN_FOLLOW`; su presencia en Production = **UNKNOWN** |
| 9 | **Mensajes privados** | `conversations`, `conversation_members`, `messages`/`private_messages` (V1) | SÍ | SÍ | SÍ | SÍ | Gate propio `C-08`: el chat privado está bloqueado |

**Lectura:** en las dos columnas de rollback de frente/dominio **todo sobrevive**; el riesgo
está en la columna de rollback de base de datos y en la cascada. El artefacto que más
protege legalmente (#6) es también el más frágil: **cuelga de `profiles` con cascada**, así
que cualquier borrado de identidad lo destruye sin preguntar.

---

## §7 · P6 — Auditoría de A1–A8 y su reverso

**Primer hallazgo, y es de forma:** los artefactos A1–A8 **no existen como SQL ejecutable**.
Hay diseño (`V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_R1.md:145-159`) y **ningún
archivo de reverso**. Por tanto cada acción se clasifica por el DDL que el diseño implica,
no por un script leído. Eso, por sí solo, impide declarar «rollback probado».

| Artefacto | Qué hace (diseño) | Reverso implicado | Clase | ¿Destruye datos de usuario? |
|---|---|---|---|---|
| **A1** | `ALTER TABLE profiles ADD COLUMN` ×4 | `ALTER TABLE … DROP COLUMN` | **ALTER** | **SÍ** para `bio` y `city` (texto que escribe la persona); NO para `access_restricted`/`age_rule_version` (sistema) |
| **A2** | `profiles_bootstrap()` + revisión del trigger | `CREATE OR REPLACE` del cuerpo previo documentado | **NOOP / ALTER** | **NO** (el trigger se restaura; no se borra ninguna fila) |
| **A3** | `CREATE TABLE onboarding_completions`, `onboarding_policy_receipts` | `DROP TABLE` | **DROP** | **SÍ — y con consecuencia legal**: el recibo de consentimiento |
| **A4** | `CREATE TABLE platform_settings`, `product_rules` + semilla | `DROP TABLE` | **DROP** | **NO** (catálogo del sistema), pero **rompe** a A5 si se retira antes |
| **A5** | 8 funciones de reglas/elegibilidad | `DROP FUNCTION` | **DROP** | **NO** (no hay datos en funciones) |
| **A6** | `CREATE TABLE profile_photo_versions`, `photo_reveal_*`; buckets `profile-original`/`profile-blurred` | `DROP TABLE` + **eliminar buckets** | **DROP + DELETE (objetos)** | **SÍ**, doble: filas de fotos **y** objetos de Storage sin copia. Además el `DROP TABLE` de `profile_photo_versions` **arrastra** `onboarding_completions` por FK en cascada |
| **A7** | 16 funciones `photo_*` | `DROP FUNCTION` | **DROP** | **NO** |
| **A8** | `REVOKE` a `public, anon`; `GRANT` a `authenticated, service_role`; políticas por tabla | `DROP POLICY`, `GRANT` de vuelta | **REVOKE / NOOP** | **NO** |

```
DESTRUCTIVE_ROLLBACK_ACTIONS = 7
  1 A1 DROP COLUMN bio
  2 A1 DROP COLUMN city
  3 A3 DROP TABLE onboarding_policy_receipts        (legal)
  4 A3 DROP TABLE onboarding_completions
  5 A6 DROP TABLE profile_photo_versions            (+ cascada a onboarding_completions)
  6 A6 DROP TABLE photo_reveal_events / photo_reveal_requests
  7 A6 eliminación de buckets profile-original / profile-blurred   (objetos sin copia)

POST_FIRST_PUBLIC_SIGNUP_SAFE = NO
```

**La contradicción, literal.** El diseño del candidato dice:
«`data_created_during_window` — Cuentas y perfiles creados por usuarios reales **no se
borran** durante el rollback: se marcan y se conservan» (`CANDIDATE_DESIGN §10`). Pero el
mismo documento describe el reverso como «revertir A1–A8 en orden inverso». Un `DROP TABLE`
no tiene una variante «marcar y conservar»: **o se ejecuta y destruye, o no se ejecuta**. La
frase de §10 sólo puede ser cierta si el reverso **se reescribe** para no hacer `DROP`
(mantener columnas de A1, dejar tablas vacías en lugar de borrarlas, dejar los buckets). Eso
no está escrito. Por tanto:

```
POST_FIRST_PUBLIC_SIGNUP_DB_ROLLBACK_SAFE = NO   (tal como está diseñado)
POST_FIRST_PUBLIC_SIGNUP_DB_ROLLBACK_SAFE = PARTIAL  (si el reverso se reescribe como preservante)
```

**Matiz de cascada que conviene tener escrito:** borrar una **cuenta** (no el esquema)
destruye en cascada profile → foto → onboarding → **recibo legal**. Hoy ese camino está
bloqueado por dos FK (`AMD-13`), pero el bloqueo es un accidente de esquema, no una
protección diseñada: si alguien resuelve `AMD-13` sin tocar las cascadas, la primera baja de
una cuenta de la ventana **borra su prueba de consentimiento**.

---

## §8 · P7 — La frontera de no retorno

```
TECHNICAL_NO_RETURN_BOUNDARY = MULTI_STAGE_BOUNDARY
```

La hipótesis de NARANJA («la primera alta pública») es **correcta para la identidad** y
**incorrecta para el rollback destructivo**. Son dos fronteras distintas y no coinciden:

| Etapa | Evento | Qué deja de ser seguro | Evidencia |
|---|---|---|---|
| **S1** | **FIRST_SUPABASE_AUTH_USER** | La **identidad**: la cuenta no se puede recrear en otro sistema (la contraseña no viaja; el correo puede colisionar). Coincide con la hipótesis de NARANJA. | `mapAuthFailure`; `signUp`; `PASSWORD_MIGRATION_FORBIDDEN` |
| **S2** | **FIRST_PROFILE_WRITE en columna de A1** (`bio`, `city`) | El reverso de **A1** (`DROP COLUMN`) pasa a destruir texto escrito por la persona | A1 §3.3 |
| **S3** | **FIRST LEGAL ACCEPTANCE** (`onboarding_accept_policy_age` → `onboarding_policy_receipts`) | El reverso de **A3** pasa a destruir la prueba del consentimiento — el daño menos reversible de todos | `ART05:68-73` |
| **S4** | **FIRST PHOTO WRITE** (objeto y fila en `profile_photo_versions`) | El reverso de **A6** destruye bytes sin copia y arrastra `onboarding_completions` | `001_photo_versions_and_storage.sql:27-45` |

**Primer momento después del cual el rollback destructivo deja de ser seguro:**
**S3 (primer recibo legal)**, porque es la primera escritura en un objeto que el reverso
borra **y** cuya pérdida tiene consecuencia legal; S2 le precede en el tiempo si la persona
escribe `bio` antes de aceptar (posible sólo si la UI lo permite antes de la aceptación — hoy
no hay adaptador de `profile.updateOwn`, así que el orden real es S1 → S3 → S4). Si por
«rollback destructivo» se incluye **restaurar una copia de seguridad**, entonces la frontera
se adelanta a **S1**, porque la copia anterior la pierde.

```
BINDING_FIRST_DESTRUCTIVE_STAGE = S3 (primer recibo legal)  — o S1 si el rollback es DATABASE_ROLLBACK
IDENTITY_BOUNDARY               = S1 (coincide con NARANJA)
```

**Y una corrección operativa:** NARANJA pide cerrar el `BACKEND_ROLLBACK` **antes** de abrir
el punto de no retorno. Este análisis lo confirma y le añade el motivo exacto: no es sólo
que destruya datos; es que **el primer recibo legal puede existir antes de que nadie se dé
cuenta** — el usuario acepta la política en el segundo paso de la incorporación.

---

## §9 · P8 — Factibilidad de MODEL C

```
MODEL_C_FEASIBILITY = REQUIRES_IMPLEMENTATION
```

MODEL C = corte + compensación (conservación y devolución). No se aprueba: se mide qué le
falta. **Ninguna de las piezas es técnicamente imposible; ninguna existe hoy.**

| Pieza | Existe | Qué falta exactamente | Evidencia |
|---|---|---|---|
| **PERSISTENCE** (preservar datos de la ventana) | NO | Reverso preservante de A1/A3/A6 (§7): no hacer `DROP`, dejar tablas y buckets | `CANDIDATE_DESIGN §10` contradice `§3.3` |
| **RECOVERY** (devolver el acceso) | NO | `auth.requestRecovery`/`completeRecovery` sin cablear; `callbackAllowlistConfigured: false` | `auth-ports.ts:11-14`; `AuthForms.tsx:232,270` invocan operaciones que caen en `BACKEND_NOT_READY` |
| **SUPPORT LOOKUP** | NO | `S-01` pendiente; sin herramienta de soporte para resolver «no puedo entrar» | registro de decisiones del owner |
| **SESSION HANDLING** | PARCIAL | La reanudación silenciosa está **demostrada** en código; falta la **política** y la revocación en bloque | `supabase-auth-session.ts:286-313` |
| **EMAIL COLLISION** | PARCIAL | Dos ramas posibles y ninguna explicada; depende de la config de GoTrue | §5 |
| **ROLLBACK PROTECTION** | NO | No existe el marcador, ni el candado que impide ejecutar el reverso destructivo | §10 |
| **NO_RETURN MARKER** | NO (diseñado aquí) | Ver §10 | — |
| **AUDIT RECEIPT** | PARCIAL | La práctica existe (sellado por hash de artefactos en este repo), no para la ventana | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3_SEAL.md` |
| **RETENTION PERIOD** (`X-02`) | NO | Decisión legal, no ingeniería | marco de NARANJA §L |

**Coste real de C, en una línea:** C no cuesta más en el corte; cuesta **un reverso que no
borre** + **una recuperación de acceso** + **un plazo de retención** + **un canal de
soporte**. Hoy hay 0 de 4.

---

## §10 · Marcador de no retorno — cómo se registraría sin crearlo

| Opción | Auditabilidad | Inmutable | Simple | Dependencia nueva | Veredicto |
|---|---|---|---|---|---|
| **Fila en base de datos** | media (si nadie la borra) | baja: `UPDATE`/`DELETE` triviales | media | DDL nueva **antes** del corte | **NO** — añade la dependencia que el marcador debería vigilar |
| **Metadatos del despliegue** (id de deployment de Vercel) | alta (id generado por la plataforma) | alta para el id | alta | ninguna | útil **como segundo testigo**, no como marcador |
| **Artefacto de release versionado** (fichero en el árbol desplegado) | alta | media: el árbol es mutable | alta | ninguna | **PARCIAL** — ver el bloqueo de abajo |
| **Recibo local firmado** (SHA-256 + firma, con copia en el árbol) | **alta** | **alta si se firma** | alta | ninguna | **RECOMENDADO** |

**Recomendación:** recibo local firmado **+** digests de contenido del árbol desplegado **+**
id de deployment como testigo secundario. Es lo único que no añade dependencia de producción
y sobrevive a que alguien edite la fila o el JSON.

**Bloqueo medido, y es serio:** el campo `changeset_sha` **no se puede producir hoy**.
`v2-integration/approved` tiene **0 archivos versionados** en Git (`git ls-files
v2-integration/approved | wc -l` → `0`) y no está ignorado: es un directorio sin commit. Un
marcador que pida el SHA del árbol canónico **no tiene de dónde sacarlo**. Alternativa
verificable y ya usada en este repo: **manifiesto por ruta con SHA-256** (ordenar por ruta,
no por hash, y sellar el digest). Con eso el marcador puede decir «este árbol exacto», no
«este commit».

**`new_identity_count`:** no se puede sacar de `auth.users` sin leerlo, y `O-01` lo prohíbe
por diseño. Opciones reales, en orden de honestidad:

1. `count(*) from profiles where created_at > marker_ts` **menos** las 4 preexistentes —
   cuenta perfiles, no identidades; un alta con trigger roto no aparecería (§13 M-M6).
2. `onboarding_policy_receipts` — cuenta aceptaciones, subconjunto declarado.
3. Admin API `GET /auth/v1/admin/users` (sólo total) — cuenta identidades, exige clave
   privilegiada y una excepción explícita a la regla de no leer `auth.users`.

**Ninguna es «fiable» sola.** La recomendación es (1) como cifra oficial **más** (3) como
verificación cruzada, declarando la diferencia. Un marcador que dice «0» sin haber medido no
es un marcador: es una promesa.

`NO_RETURN_MARKER_IMPLEMENTATION = DESIGNED` (nada escrito, nada firmado).

---

## §11 · Rollback de frente y de dominio

```
FRONTEND_ROLLBACK_PRESERVES_SUPABASE_DATA = YES
DOMAIN_ROLLBACK_PRESERVES_SUPABASE_DATA   = YES
```

Un despliegue y un cambio de dominio no tocan `auth.users`, ni las tablas de V2, ni Storage:
son capas distintas. El dato que hay que declarar no es «se preserva» (es trivial) sino
**qué adaptadores del V1 quedarían incapaces de mostrar esos usuarios**:

| Adaptador V1 | Qué pasaría con un usuario creado en V2 | Evidencia |
|---|---|---|
| `AuthContext` / `FirebaseAuthProvider` | No puede autenticarlo: el build sirve Firebase | `AuthContext.jsx:1484-1493` |
| `supabaseProfileService.getSupabaseProfile` | **No lo vería**: lee su propia fila con `.eq('id', selfId)` tras verificar la sesión de ese usuario | `src/services/supabaseProfileService.js:152-163` |
| `SupabaseAuthProvider` (si el build se hiciera con `VITE_AUTH_PROVIDER=supabase`) | **Sí lo autenticaría**, pero el dominio de V1 está anclado a Firebase (OPIN en Firestore) | `supabase.js:145-152` |
| Landing / lobby / chat de V1 | No lo reconocen: su identidad es Firebase | código V1 |

**Conclusión documental aceptable:** `DATA_PRESERVED = YES`, el acceso se pierde, y **existe
un camino parcial** (build V1 con Supabase) que no se había considerado y que **no** resuelve
el producto: autenticaría a la persona pero la dejaría en un V1 cuyo dominio es Firebase.

---

## §12 · Política de rollback de base de datos

```
AFTER_NO_RETURN_SQL_ROLLBACK = PARTIALLY_FORBIDDEN
```

| Momento | Permitido | Prohibido |
|---|---|---|
| **ANTES del marcador** (`S0–S1`) | Reverso completo de A1–A8; `DROP TABLE` de lo creado; retirar buckets **vacíos**; `REVOKE`/`DROP POLICY`; restaurar el cuerpo del trigger | nada, salvo tocar las 4 cuentas de `O-01` |
| **DESPUÉS del marcador** | `DROP FUNCTION` (A5, A7); `DROP POLICY` / `REVOKE` (A8); `CREATE OR REPLACE` del trigger (A2); desactivar RPCs; **dejar tablas vacías** | `DROP TABLE` de A3/A6; `DROP COLUMN` de A1 con datos; eliminar buckets con objetos; cualquier `DELETE` sobre `profiles`/`auth.users` de la ventana; restaurar una copia anterior a S1 |
| **En ambos** | — | `DROP` de objetos de V1; tocar `auth.users` preexistentes |

**Regla de oro que se propone, en una línea:** después del marcador, el esquema **sólo se
puede replegar, no borrar** — se retiran funciones y permisos, se dejan tablas y objetos en
su sitio, aunque nada los use. Es la única forma de que «conservar» sea cierto.

---

## §13 · MORADO ANSWERS TO NARANJA (M-ID-01)

### M-M1 · ¿Es factible una convivencia con las restricciones congeladas?

**ANSWER.** Técnicamente **construible**, pero **no útil** sin violar `NO_FAKE_IDENTITY_EQUIVALENCE` en la práctica: un usuario Legacy no tiene identidad Supabase, y toda operación V2 exige una (`auth/v1/user`). Construir el puente = Admin SDK de Firebase en servidor + `user_migration_map` escrito y leído + endpoint de canje + segundo adaptador + `service_role` en el runtime. Coste: alto y no medido. Beneficio: el Legacy sigue dependiendo de un canje en cada inicio.

**EVIDENCE.** §1, §2, §3; `handler.ts:225-232`; `capabilities.json` (`firebaseRuntime`, `NOT_NEEDED_V2`).

**STATUS.** `NEEDS_EXPERIMENT` para el puente; `DEMONSTRATED` que hoy no existe.

### M-M2 · ¿Puede una sesión Firebase proyectarse en `AuthSession` y qué devolverían `photo.*` e `is_eligible`?

**ANSWER.** Proyectarse en la **forma** sí (el tipo no tiene campo de proveedor); devolver un
`ownProfileId` válido, no: ese id es el `sub` de Supabase. `photo.*` y `is_eligible` se
resuelven en servidor con `auth/v1/user`; sin identidad Supabase devuelven `AUTH_REQUIRED` /
`FORBIDDEN`, no un perfil vacío.

**EVIDENCE.** `models.ts:29-33`; `handler.ts:225-232`; `photo/route.ts` (denegaciones `AUTH_REQUIRED`).

**STATUS.** `DEMONSTRATED`.

### M-M3 · ¿Hay una forma de dar señal útil sin revelar existencia?

**ANSWER.** Sí en la **forma** (un mensaje genérico único para «alta hecha» y «correo ya
usado»), no hoy en el **producto**: el copy diferenciado y el canal `S-01` no existen. Y hay
un caso peor: si GoTrue responde 200 en la colisión, el usuario ve «revisa tu correo» y no
llega ningún correo.

**EVIDENCE.** `supabase-auth-session.ts:124,415-421`.

**STATUS.** `PARTIAL` / `NEEDS_EXPERIMENT` (rama según configuración del proyecto).

### M-M4 · Refresh tokens tras rollback: validez, caducidad, revocación, reanudación

**ANSWER.** La **reanudación está demostrada**: en el primer `auth.getState` el adaptador
canjea el refresh token guardado y vuelve a `signed_in` sin pedir contraseña. La **validez en
servidor** no se puede medir offline: un rollback de despliegue no revoca nada, y la
caducidad la fija el proyecto. La **revocación en bloque** existe como capacidad de GoTrue
(admin) pero **no está cableada** en V2.

**EVIDENCE.** `supabase-auth-session.ts:286-313` (reanudación); `session-vault.ts:23-25`
(sólo refresh token y userId, `sessionStorage`); no hay llamada de revocación en `src/`.

**STATUS.** Reanudación `DEMONSTRATED`; política de sesiones `NEEDS_EXPERIMENT`.

### M-M5 · ¿El reverso de A8 hace `DROP`? ¿Puede preservar?

**ANSWER.** El reverso **no existe como script**; el diseño implica `DROP` de A3/A6 y `DROP
COLUMN` de A1 (7 acciones destructivas, §7), mientras el texto afirma que los datos «no se
borran». **Puede** rediseñarse para preservar: retirar funciones y permisos, dejar tablas y
buckets. Es una decisión de diseño escrita y barata; hoy no está escrita.

**EVIDENCE.** `CANDIDATE_DESIGN §3.3` vs `§10`; `ART05:84-86`; `001_photo_versions_and_storage.sql:29`.

**STATUS.** `DEMONSTRATED` (leyendo el diseño) + `NOT_DEMONSTRATED` (la promesa de §10).

### M-M6 · El guard `a52_freeze_block_profile_insert`: ¿bloquea el alta o deja huérfano?

**ANSWER.** **Bloquea el alta entera; no deja huérfano.** El guard es `BEFORE INSERT` sobre
`profiles` (`a52_freeze.sql:6-8`); el trigger de registro es `AFTER INSERT ON auth.users` y
escribe en `profiles` (`202608270001:98-124,171`). La excepción del guard aborta la sentencia
que insertó en `auth.users` — misma transacción, misma base — así que **no queda usuario sin
perfil**. El usuario ve un error de servidor (`SERVICE_ERROR` retryable), no un estado a
medias.

**EVIDENCE.** `a52_freeze.sql:6-8`; `202608270001_identity_profiles.sql:98-124`.

**STATUS.** `DEMONSTRATED_BY_SEMANTICS` (no ejecutado). **Matiz importante:** el guard
**nunca se aplicó** (`step2_applied: false`), así que hoy el alta **sí** crea perfil vía
trigger — y si ese trigger no existiera en Production (UNKNOWN), el alta dejaría un
`auth.users` sin `profiles` y quedaría en `blocked` sin error visible.

### M-M7 · ¿Las filas de `profiles` creadas por V2 aparecen en superficies de V1?

**ANSWER.** En el **servicio de perfil** de V1, no: lee su propia fila (`.eq('id', selfId)`)
tras verificar la sesión de ese usuario. En superficies que lean `profiles` **anónimamente**
sí serían visibles a nivel de tabla, porque es la misma tabla y el grant anónimo existe en
Production (3 filas legibles). El consumidor de esas lecturas anónimas **no está en este
árbol**.

**EVIDENCE.** `supabaseProfileService.js:152-163`; `CANDIDATE_DESIGN §3.1` (fila `grants`).

**STATUS.** `DEMONSTRATED` para el servicio de perfil; `NEEDS_EXPERIMENT` para las
superficies anónimas.

### M-M8 · Marcador: ¿de dónde sale `new_identity_count` y cómo se escribe a prueba de manipulación?

**ANSWER.** Ver §10: no hay fuente única fiable; lo correcto es `profiles` desde el
timestamp del marcador **con verificación cruzada** por el total de la Admin API, declarando
la diferencia. Y hay un bloqueo concreto: `changeset_sha` **no es producible** porque
`approved/` tiene 0 archivos en Git; el marcador debe sellar un **manifiesto por ruta**, no
un commit. A prueba de manipulación: recibo firmado fuera de la base + copia en el árbol.

**EVIDENCE.** `git ls-files v2-integration/approved | wc -l` → 0; `O-01` (no leer `auth.users`).

**STATUS.** `DEMONSTRATED` (informe de métodos); `NEEDS_EXPERIMENT` (cifra real).

---

## §14 · Límites honestos

1. **A1–A8 no existen como SQL.** Todo el análisis de reversos es sobre el diseño. Un
   reverso escrito puede ser distinto — y precisamente por eso este gate no puede certificar
   «rollback probado».
2. **Production no se midió aquí.** Los nombres de tabla salen de las migraciones del repo y
   del paquete de QA; el backend vivo ya desmintió al repo una vez (`avatars`). Los conteos
   reales los dirá el preflight R3, que sigue sin ejecutarse.
3. **La rama de colisión de correo depende de la configuración de GoTrue** y no se puede
   resolver offline.
4. **`DEMONSTRATED_BY_SEMANTICS` no es una medición.** M-M6 es el caso claro: la conclusión
   es correcta por semántica de PostgreSQL, pero no se ejecutó.
5. **Nada de este documento cambia el veredicto de NARANJA.** `PUBLIC_SWITCH_BLOCKED = YES`
   sigue siendo cierto, y ahora con un motivo más preciso: no es sólo que la identidad no
   vuelva; es que el rollback de esquema, tal como está diseñado, **destruye** lo que el
   modelo C promete conservar.

---

## OUTPUT

```
Q1_COEXISTENCE
COEXISTENCE_FEASIBILITY      = REQUIRES_IMPLEMENTATION
CURRENT_COEXISTENCE          = NOT_IMPLEMENTED
PROVIDER_SELECTOR_IN_V2      = NONE (0 lectores de VITE_AUTH_PROVIDER)
PROVIDER_SELECTOR_IN_V1      = PRESENT (default firebase)

Q2_BRIDGE
CURRENT_BRIDGE_READERS       = 0
CURRENT_BRIDGE_WRITERS       = 0
BRIDGE_FLAGS_LIVE            = 0  (2 declarados, 2 sin lector)
BRIDGE_CONFIRMED             = YES

Q3_SESSION
SESSION_COEXISTENCE          = NOT_IMPLEMENTED
SILENT_SESSION_RESUME        = DEMONSTRATED
IDENTITY_CONFUSION_RISK      = NONE (no hay comparación por correo ni por proveedor)

Q4_EMAIL
EMAIL_COLLISION_BEHAVIOR     = PARTIAL
O01_RESPECTED                = YES (0 lecturas de auth.users)

Q5_WINDOW_USER
WINDOW_USER_ARTIFACTS_MAPPED = 9/9

Q6_ROLLBACK
A1_A8_EXECUTABLE_ARTIFACTS   = 0
DESTRUCTIVE_ROLLBACK_ACTIONS = 7
POST_FIRST_PUBLIC_SIGNUP_DB_ROLLBACK_SAFE = NO
ROLLBACK_WRITTEN_AS_DESIGNED_DESTROYS_WINDOW_DATA = YES

Q7_BOUNDARY
TECHNICAL_NO_RETURN_BOUNDARY = MULTI_STAGE_BOUNDARY
IDENTITY_BOUNDARY            = FIRST_SUPABASE_AUTH_USER
FIRST_DESTRUCTIVE_STAGE      = FIRST_LEGAL_ACCEPTANCE
NARANJA_HYPOTHESIS           = CORRECT_FOR_IDENTITY / INCOMPLETE_FOR_DATA

Q8_MODEL_C
MODEL_C_FEASIBILITY          = REQUIRES_IMPLEMENTATION
MODEL_C_PIECES_PRESENT       = 0/4 (reverso preservante · recuperación · retención · soporte)

MARKER
NO_RETURN_MARKER_IMPLEMENTATION = DESIGNED
MARKER_CHANGESET_SHA_PRODUCIBLE = NO (approved/ tiene 0 archivos en Git)
MARKER_RECOMMENDED_SUBSTRATE    = SIGNED_LOCAL_RECEIPT + MANIFEST_BY_PATH

ROLLBACK
FRONTEND_ROLLBACK_PRESERVES_SUPABASE_DATA = YES
DOMAIN_ROLLBACK_PRESERVES_SUPABASE_DATA   = YES
AFTER_NO_RETURN_SQL_ROLLBACK              = PARTIALLY_FORBIDDEN

IDENTITY_TECHNICAL_UNKNOWNS_REMAINING = 5
  1. Configuración real de GoTrue (rama de colisión / confirmación de correo)
  2. Existencia del trigger handle_new_user_profile en Production
  3. Consumidor real de la lectura anónima de profiles
  4. Validez y caducidad de refresh tokens en el proyecto
  5. Presencia real de private_requests/onboarding_* en Production

PUBLIC_SWITCH_BLOCKED = YES
PHOTO_RUNTIME         = PARTIAL (congelado)

CODE_CHANGED         = NO
APPROVED_CHANGED     = NO
FIREBASE_CHANGED     = NO
SUPABASE_CHANGED     = NO
PRODUCTION_CHANGED   = NO
SQL_REMOTE_EXECUTED  = NO
AUTH_USERS_CHANGED   = 0
STORAGE_CHANGED      = NO
DEPLOY               = NO

VERDICT = V2_IDENTITY_CUTOVER_TECHNICAL_FEASIBILITY_AND_ROLLBACK_BOUNDARY_READY
```

**STOP.**
