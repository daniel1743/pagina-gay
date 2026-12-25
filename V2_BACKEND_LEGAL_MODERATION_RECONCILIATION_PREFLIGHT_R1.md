# V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_PREFLIGHT_R1

**Rol:** AGENTE 2 MORADO — SUPABASE / BACKEND / SECURITY / QA
**Modo:** `READ_ONLY / RECONCILIATION / PRE_IMPLEMENTATION`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios`
**Repo:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**QA:** `lbabocnkvdxjuddbaarn` · **Production:** `uvggszuvxdrdbaaedqyr`

```
PRODUCTION_CHANGED   = NO
SQL_REMOTE_EXECUTED  = NO
DEPLOY               = NO
OPIN                 = HIDDEN (sin cambios)
ESENCIAS             = HIDDEN (sin cambios)
BACKEND_MUTATED      = NO
ARTEFACTO_EJECUTADO  = NINGUNO
```

---

## §0 · Veredicto y banderas

```
V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_READY
```

| BANDERA | RESULTADO |
|---|---|
| `MODERATION_QA_PACKAGE_STILL_EXECUTABLE` | **YES_WITH_AMENDMENTS** |
| `LEGAL_ACCEPTANCE_BACKEND` | **DRIFTED** |
| `ACCOUNT_DELETION_BACKEND` | **MISSING** |
| `PHOTO_PHYSICAL_DELETION` | **MISSING** |
| `AUTH_SESSION_BACKEND` | **PRESENT** (sustrato) · sin operación compuesta |
| `SESSION_BEARER_BRIDGE` | **READY_TO_IMPLEMENT** |
| `SUSPECTED_MINOR_FLOW` | **GAP** |
| `CONFIRMED_MINOR_FLOW` | **GAP** |
| `RETENTION_PURGE` | **MISSING** |
| `SAFETY_REPORT_CASE_BRIDGE` | **MISSING** |
| `NOTIFICATION_TAXONOMY_21_READY` | **NO** (18/21 tras el paquete) |

**Qué significa `READY` aquí, y qué no.** Significa que el paquete de moderación
**no contradice** el Legal `R2`: puede aplicarse en QA sin deshacer una decisión del
owner ni crear una retención contradictoria. **No** significa que el paquete implemente
menores (`R-17`/`R-18`), ni que exista borrado físico, ni que nada de esto pueda ir a
Production. Las tres afirmaciones serían falsas.

---

## §1 · Método, y los límites de este informe

Leídos íntegros los doce documentos base (6 de moderación incluido el SQL, 3 de legal,
2 de foto, 1 de baja de cuenta) y contrastados contra el código de los artefactos SQL
y contra el manifiesto `capabilities.json` del frontend canónico.

| Instrumento | Uso |
|---|---|
| Lectura del SQL ya validado (70/70 en PostgreSQL 17.11 local) | estructura real de tablas, `CHECK`, RPC, triggers |
| `capabilities.json` (`2.0.0-design.2`, `r7-design2-20261022.1`) | superficie que el cliente V2 puede invocar |
| Esquema aplicado en QA según los gates certificados (`V2_P0_*`) | qué existe hoy en `lbabocnkvdxjuddbaarn` |
| Inventario medido de QA (`V2_MODERATION_..._PREFLIGHT_R1` §2) | 23 tablas, 53 RPC, ausencia de las 9 tablas de moderación |

**Lo que este informe NO pudo medir, y por qué.** Desde esta máquina no hay canal SQL a
QA (sólo publica IPv6, sin registro A). Todo lo que depende del catálogo vivo —políticas
RLS, ACL por defecto, `storage.buckets.public`, constraints heredados— queda
`UNVERIFIED` y se entrega como verificador de sólo lectura (§J y entregable 4), no como
afirmación.

---

## §2 · Los hechos que gobiernan la reconciliación

### 2.1 El contrato V2 no tiene superficie de moderación

`capabilities.json` — 102 operaciones, 33 grupos:

```
app auth onboarding profile people ahora opin requests privateChat rooms presence
notifications preferences notificationPreferences safety photo realtime guest
firebaseRuntime paidVerification selfieDocument forum events rewards gaming
featuredAds push socialAlbum typing deviceSessions accountDeletion
personFavorites personFollow adminPrototype
```

**No existe `moderation.*`, `staff.*`, `archive.*` ni `staffAlerts.*`.** El grupo
`safety` tiene cinco operaciones (`block`, `unblock`, `listBlocked`, `report`,
`listOwnReports`) y ninguna crea ni gestiona un caso.

Consecuencia que ordena todo lo demás: **el paquete de 24 RPC es backend puro.**
Hoy ningún cliente V2 puede llamarlo, y no es un defecto del paquete: falta la
superficie de contrato, que es de ingeniería. `accountDeletion` sí existe en el
manifiesto, como `NOT_NEEDED_V2` / `UNSUPPORTED` / `available:false`.

### 2.2 El paquete de moderación, en números

| Pieza | Medida |
|---|---|
| Tablas nuevas | **10** (9 de dominio + `moderation_rollback_snapshot`) |
| Funciones nuevas | **7** en el sustrato (2 de trigger, 1 helper de rango, 2 de autoridad, 1 de auditoría, `notification_emit` reemplazada) |
| RPC | **24** |
| Trigger | **2** (append-only de auditoría, inmutabilidad de acciones) |
| Políticas RLS | **0** — denegación total; todo pasa por RPC `security definer` |
| Checks del verificador | **21** |
| Pruebas locales | **70/70** en PostgreSQL 17.11 desechable, con rollback probado |

Estados del caso: `received → triaged → in_review → actioned → appealed → closed`.
Acciones: 15 en el `CHECK` de `moderation_actions`, de las que `moderation_decide`
acepta 9 (contenido) y `moderation_apply_sanction` produce 3 (cuenta).

### 2.3 Los dos vocabularios de `target_type` no coinciden

Este es el hallazgo técnico más consecuente del gate.

| Fuente | Valores admitidos |
|---|---|
| `safety_report()` — el único escritor de `reports` del cliente | `profile`, `opin`, `comment`, `message` |
| `moderation_cases.target_type` (`CHECK`) | `opin_post`, `opin_comment`, `historical_post`, `historical_comment`, `essence`, `essence_reply`, `profile`, `public_message`, `private_message` |
| `moderation_open_case_from_report()` | copia literal `reports.target_type` → `moderation_cases.target_type` |

**Sólo `profile` cruza los tres.** Un caso abierto desde una denuncia real de
contenido (`opin`, `comment`, `message`) viola el `CHECK` con `23514`. El fixture local
no lo detecta porque inserta filas de `reports` directamente con `opin_post`,
`historical_post` y `opin_comment`, valores que `safety_report` **nunca** produce.

Segundo efecto del mismo diseño: `safety_report` sólo escribe `target_user_id` cuando
`target_type = 'profile'`. En una denuncia de contenido el autor del contenido no se
resuelve, así que el caso nace con `target_author_profile_id = NULL` → sin aviso al
autor y sin vínculo para sancionar.

### 2.4 Una sanción no restringe nada

`profiles.access_restricted` es el único interruptor de acceso que el sistema consulta
(`is_eligible()` lo exige `false` para considerar elegible a alguien, y lo propaga
`onboarding_get_state`). **Ninguna función del paquete lo escribe**, y
`moderation_apply_sanction()` no lo toca: registra la fila en `account_sanctions` y deja
la cuenta exactamente igual de operable.

Es decir: hoy `restrict`, `suspend` y `ban` son **registros**, no medidas. Y eso es
justo el mecanismo que la política de menores necesita para su «suspensión preventiva».
No es un detalle de menores: es un defecto de la moderación de cuentas completa.

### 2.5 `legal_hold` existe, pero sólo dentro del caso

`moderation_cases.legal_hold ∈ (none, held, released)`, sólo `owner` lo cambia, bloquea
`moderation_close_case()` y emite alerta al owner. Correcto **para el cierre del caso**.
No tiene ninguna relación con los caminos de borrado (que no existen) ni con el
contenido: es una propiedad de la fila del caso, no del sujeto.

---

## §A · Menores (`D-LEG-04`)

### A.1 Lo que exige la política

```
SUSPECTED_MINOR              = suspensión preventiva + revisión humana
CONFIRMED_MINOR              = cierre de cuenta + eliminación de datos + retención mínima
CONFIRMED_MINOR_GRACE_PERIOD = NONE
AUTOMATED_ACCOUNT_CLOSURE    = FORBIDDEN
```

### A.2 Qué encuentra el paquete, pregunta por pregunta

| PREGUNTA | RESPUESTA MEDIDA |
|---|---|
| ¿Quién puede marcar `suspected_minor`? | **Nadie.** No existe el concepto. Lo más cercano: un `moderator`+ abre un caso desde una denuncia. Pero no hay creación de caso fuera de una denuncia (`moderation_open_case_from_report` es la única puerta), así que un indicio detectado en una conversación **no puede entrar al sistema** |
| ¿Quién puede confirmar `minor`? | **Nadie.** No hay acción, estado ni tabla que represente la confirmación |
| ¿Qué rango humano puede ordenar el cierre? | **No decidido.** `D-LEG-04` dice «una persona con competencia» y no nombra rango. **No se inventa**: es una decisión del owner (§A.5) |
| ¿Qué acción existente es «suspensión preventiva»? | **Ninguna que se ejecute.** `moderation_apply_sanction('suspend')` exige `supervisor`+, duración 1–30 días (o sin límite en `admin`+), marca el caso `actioned`, es **apelable** a 14 días y entra en la clase de retención de *sanciones* (24 m). Y además **no restringe el acceso** (§2.4). Mapear «medida cautelar» a esa acción sería convertirla en sanción, que es exactamente lo que el contrato prohíbe |
| ¿Qué operación nueva haría falta? | Ver §A.4 |
| ¿Cómo se audita sin conservar datos innecesarios del menor? | `moderation_audit` es append-only y guarda `before`/`after` en jsonb y `reason_code`; `moderation_actions` admite `reason_text` libre. El diseño debe fijar `reason_code` cerrado (`suspected_minor`, `minor_confirmed`, `minor_dismissed`) y **prohibir texto libre y cuerpos** en esas filas. La evidencia vive en el contenido denunciado, y el contenido se elimina: lo que se conserva es el **hecho administrativo**, no su prueba |

### A.3 Clasificación

```
SUSPECTED_MINOR_FLOW = GAP
CONFIRMED_MINOR_FLOW = GAP
```

No es `MAPPABLE`: mapear a `suspend` produciría un registro que dice «sanción» donde la
política dice «medida cautelar», sobre un mecanismo que además no surte efecto.

### A.4 Qué tendría que existir (diseño, no implementación)

| Pieza | Función |
|---|---|
| `account_holds` (nueva) | `(profile_id, kind='preventive_minor', state, reason_code, opened_by, opened_at, released_by, released_at)`; la **suspensión preventiva** vive aquí, no en `account_sanctions` |
| Escritura de `access_restricted` | una sola función de servidor que lo ponga a `true` con una fila de hold activa y a `false` al liberar. Es el arreglo de §2.4 y sirve también para `restrict/suspend/ban` |
| `minor_reviews` (nueva) | `(profile_id, state ∈ suspected/confirmed/dismissed, source, hold_id, case_id?, opened_by, reviewed_by, decided_at, outcome_code)` |
| `moderation.openMinorReview` | `moderator`+ abre la revisión y aplica el hold en la misma transacción |
| `moderation.confirmMinor` | **una persona**; cierra la cuenta y encola la eliminación (`R-18`), con `grace = 0` |
| `moderation.dismissMinor` | libera el hold y restaura |
| Guardas | `AUTOMATED_ACCOUNT_CLOSURE = FORBIDDEN` se cumple por construcción: ninguna función de moderación se ejecuta en un job; todas exigen `auth.uid()` con membresía activa. `reviewed_by <> opened_by` para el hold preventivo (evita que quien sospecha confirme solo) |

**Dependencia dura:** `confirmMinor` no puede existir antes que `R-09`. Hoy «eliminar los
datos» significaría «marcar filas», y la promesa sería falsa (ver §D).

### A.5 Decisión del owner que bloquea el diseño

> **¿Qué rango puede confirmar un menor y ordenar el cierre?**
> Candidatos, sin recomendación única: `owner` sólo (coherente con `legal_hold` y con la
> materia más sensible del paquete) · `supervisor`+ con confirmación del `owner` ·
> `admin`+. **No se implementa ninguna opción hasta que el owner elija.**

---

## §B · `legal_hold` y retención (`D-MOD-06`, `D-07 = B`)

### B.1 Lo que el paquete hace con la retención

| Comprobación | Resultado |
|---|---|
| ¿Crea plazos numéricos nuevos? | **No.** Ninguno. Los únicos números son los de `D-MOD-06`, restados sin tocar |
| ¿Purga algo? | **No.** No hay job, ni `pg_cron`, ni columna de vencimiento, ni borrado por antigüedad (`D6` declarada) |
| ¿Contradice las clases de `D-07`? | **No.** Sus tablas caen en `R-CLASS-MODERATION` (`C-10`, `C-11`) y `reports` en `C-10`; `archive_overlays` en `C-17` |
| ¿Distingue archivo ≠ retención de moderación ≠ baja? | **Archivo sí** (overlay de visibilidad, sin contador). **Retención de moderación: sólo como concepto documentado.** **Baja: no existe** |
| ¿`legal_hold` prevalece? | **Dentro del caso, sí** (bloquea el cierre). **Fuera del caso, no puede**: ningún camino de borrado lo consulta porque no hay caminos de borrado |

### B.2 Los tres huecos exactos

1. **`RETENTION_PURGE = MISSING`.** Coherente con `D-07` («ninguna tabla se publica sin
   purga»), pero significa que **cero clases están en cumplimiento automático**. La clase
   con plazo aprobado (moderación, 24/12) es justo la que no tiene mecanismo.
2. **`legal_hold` no es transversal.** `R-CLASS-LEGAL_HOLD` prevalece sobre todas las
   clases, pero hoy vive en una columna del caso. Para que prevalezca de verdad hace falta
   un sujeto: `(subject_type, subject_id)` con `held`/`released`, consultable por cualquier
   ejecutor de borrado antes de borrar.
3. **`moderation_rollback_snapshot`** guarda la definición de una función y no tiene clase
   ni plazo. No es dato personal, pero es una tabla sin criterio: debe declararse
   `R-CLASS-TECHNICAL` y vaciarse al revertir.

### B.3 Qué se conserva intacto

`D-MOD-06` = 24 m (acciones, apelaciones, sanciones, membresías) · 12 m (lecturas de
contexto) · `legal_hold` indefinido y prevalente. **Cero cambios propuestos.**

---

## §C · Baja de cuenta

### C.1 Estado

```
ACCOUNT_DELETION_BACKEND = MISSING
```

- Manifiesto: `accountDeletion` = `NOT_NEEDED_V2`, `available:false`, `UNSUPPORTED`.
- Esquema: **cero** apariciones de `pending_deletion`, `deletion_scheduled`,
  `account_deletion` en todo el SQL V2 (búsqueda en `--include=*.sql`, sin resultados).
- Handoff `R1`: cuatro operaciones (`getStatus`, `request`, `cancel`,
  `execute[serverOnly]`), ventana de 7×24 h calculada en servidor, `legal_hold` prevalece.

### C.2 Los cinco conceptos que no pueden compartir campo

| Concepto | Quién lo decide | Plazo | Existe hoy |
|---|---|---|---|
| Baja ordinaria | La persona | 7 días cancelables | **no** |
| Sanción (`restrict/suspend/ban`) | Staff, con escalón | dura lo que fije el escalón | registro sí, efecto **no** (§2.4) |
| Suspensión preventiva (menor) | Staff, cautelar | hasta la revisión | **no** |
| Cierre por menor confirmado | Una persona | **0 días** | **no** |
| `legal_hold` | Obligación externa, sólo owner en casos | indefinido | dentro del caso |

Regla que el diseño debe respetar y que hoy nadie incumple porque no hay nada:
`status` de la baja y `state` de la sanción **no** son el mismo eje; una cuenta baneada no
está en `pending_deletion`, y una cuenta en `pending_deletion` no está sancionada.

### C.3 Lo que se necesita, en orden

`R-07` (4 operaciones) → `R-08` (legal_hold omite, no aborta) → `R-09` (borrado real, §D)
→ `R-18` (variante sin ventana, disparador `CONFIRMED_MINOR`). `R-18` **no** puede ir antes
de `R-09`: prometería borrado inmediato sobre un sustrato que no borra.

---

## §D · Borrado físico de la foto (`R-09`, `R-10`)

### D.1 Inventario auditado

| Objeto | Dónde | Sobrevive a la baja | Sobrevive al cambio de foto |
|---|---|---|---|
| Objeto original | bucket privado `profile-original` (10 MB, jpeg/png/webp) | **SÍ** | **SÍ** |
| Objeto difuminado | bucket privado `profile-blurred` (4 MB) | **SÍ** | **SÍ** |
| `profile_photo_versions` (fila) | `public` | no (`on delete cascade` desde `profiles`) | no (se marca `retired`) |
| `photo_reveal_requests` (fila) | `public` | no (`cascade`) | **sí** como registro histórico; el índice de versión la liga |
| `photo_reveal_events` (fila) | `public` | no (`actor` cascade; `request_id` → `set null`) | sobrevive con `request_id` nulo |

### D.2 Lo que impide borrar, medido

1. **No existe función de borrado.** El ciclo de vida es
   `photo_begin_upload → photo_activate → photo_set_derivative`, con `photo_fail` y
   `photo_cancel`, que **sólo cambian estado**. Nada llama a la API de Storage para borrar.
2. **El cliente tampoco puede.** El contrato prohíbe el canal cliente→Storage y no hay
   función de servidor que lo haga.
3. **Las políticas de Storage son asimétricas.** Para `profile-original` hay política de
   `INSERT` y de `DELETE` del dueño sobre su carpeta, **y ninguna de `SELECT`**. Para
   `profile-blurred` **no hay ninguna política**: ni lectura, ni escritura, ni borrado.
   Es decir, el derivado sólo se puede borrar con `service_role`.
4. **Consecuencia exacta de `R-22`:** las cuatro frases del paquete legal que prometen
   borrado («con la baja, incluida la eliminación del archivo de imagen», «tu foto
   original y su versión difuminada», «tu foto y sus versiones derivadas», y la de menor
   confirmado) son **hoy falsas**, y seguirán siéndolo hasta que exista y se mida el
   borrado.

### D.3 Qué debe hacer un ejecutor de borrado (diseño)

```
1. resolver el sujeto (profile_id)
2. consultar legal_hold(subject) → si held: se omite ese sujeto, no se aborta el resto
3. listar objetos: (original_bucket, original_path) y (blurred_bucket, blurred_path)
   de TODAS las versiones del perfil, incluidas las retired
4. storage.remove([...]) con service_role — borrar el derivado PRIMERO o ambos en la
   misma operación; nunca dejar el original sin su derivado ni al revés
5. verificar con storage.objects que no queda ninguna fila con esos nombres
6. sólo entonces marcar la versión como borrada / eliminar el perfil
7. escribir el hecho en auditoría con counts, no con rutas
```

### D.4 Restricciones de auditoría

`photo_reveal_events` guarda `action='read_original'`. Si el perfil se elimina, esos
eventos desaparecen por `cascade`; si el expediente de moderación debe conservar el hecho
de que alguien abrió un original, hoy **no queda constancia**: `moderation_audit` no
registra accesos a foto. Para el protocolo de menores esto importa: el rastro debe
sobrevivir a la eliminación del sujeto, y hoy ese puente no existe.

```
PHOTO_PHYSICAL_DELETION = MISSING
R-09 = ABIERTO · R-10 = ABIERTO · R-22 = VIGENTE (4 frases bloqueadas)
```

---

## §E · Recibos de aceptación

```
LEGAL_ACCEPTANCE_BACKEND = DRIFTED
```

### E.1 Lo que pide la política (`R-01`, `R-02`, `R-03`)

Por documento y por aceptación: `user_id`, `document_type`, `document_version`,
`accepted_at` (servidor), `acceptance_source`. Cuatro documentos versionados: `terms`,
`privacy`, `norms`, `age`.

### E.2 Lo que hay en QA

```sql
create table public.onboarding_policy_receipts (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  policy_version     text not null,
  age_rule_version   text not null,
  age_attestation    boolean not null default true check (age_attestation),
  accepted_at        timestamptz not null default now(),
  client_mutation_id text not null
);
```

`onboarding_accept_policy_age(policy_version, age_rule_version, age_attestation, client_mutation_id)`
hace `insert … on conflict (user_id) do update`, y **sí** compara las versiones con las
vigentes (`POLICY_REQUIRED` si difieren) — es decir, `R-06` está **presente en QA** y
sólo en QA: Production no tiene este sustrato.

### E.3 Clasificación campo por campo

| Elemento | Estado | Detalle |
|---|---|---|
| `user_id` | `PRESENT` | clave primaria |
| `accepted_at` servidor | `PRESENT` | `default now()`, no lo envía el cliente |
| `document_version` | **`DRIFTED`** | existe como `policy_version` **y** `age_rule_version` en la **misma fila**: un paso registra dos documentos |
| `document_type` | **`MISSING`** | no hay columna; el tipo está implícito en la posición |
| `acceptance_source` | **`MISSING`** | no existe en ningún sitio |
| Recepción por documento | **`MISSING`** | `policy_version` es un único valor para términos + privacidad (+ normas, cuando existan) |
| Historial | **`MISSING` por diseño** | `on conflict do update` sobreescribe: sólo queda la última aceptación. `D-LEG-03` pide mostrar qué aceptó y cuándo; con esta tabla sólo se puede mostrar la última |
| Clave `norms` en `requirements` | **`MISSING`** | `presentation-rules` exige `age` AND `policy` |
| Consulta de aceptaciones propias (`R-03`) | **`MISSING`** | ninguna RPC devuelve recibos |
| `profiles.community_policy_accepted_at/version` | `DRIFTED` | tercera copia del mismo hecho, escrita por el mismo RPC |

**Ningún dato se pierde al migrar**: la tabla actual puede conservarse como vista de la
última aceptación, pero una fila por usuario no puede sostener `D-LEG-03`.

---

## §F · Sesión y autenticación

```
AUTH_SESSION_BACKEND = PRESENT
SESSION_BEARER_BRIDGE = READY_TO_IMPLEMENT
```

### F.1 Sustrato medido

| Pieza necesaria | Existe | Evidencia |
|---|---|---|
| Identidad | **sí** — Supabase Auth (`auth.users`), perfil `public.profiles` con `id` uuid | identidades reales creadas y usadas en el gate de foto: tokens reales contra el endpoint real, 15/15 |
| `auth.uid()` dentro de RPC | **sí** | todas las RPC de producto lo usan |
| `auth.getState` (compuesto) | **no** como función | pero sus insumos existen: `onboarding_get_state()`, `is_eligible()`, `person_card()`/`profile_card()`, `product_rules`, `user_preferences` |
| Bearer para el runtime de foto | **sí** | `src/v2/photo-ports.ts` ya lo acepta; el gate de runtime lo probó con tokens reales |
| Identidad para aceptación legal | **sí** | `onboarding_accept_policy_age` deriva `user_id` de `auth.uid()` |
| Estado de onboarding | **sí** | `onboarding_get_state`, `onboarding_requirement_state`, `is_eligible` |

**Nada del backend falta para una sesión V2.** Lo que falta es de otra capa: una operación
de contrato `auth.getState` (hoy `BACKEND_NOT_READY` en el manifiesto, decisión de
ingeniería) y un adaptador de cliente que guarde el JWT y llame a
`setPhotoRuntimeAccessToken(token)` —hoy con **cero llamadores**—.

### F.2 La única arquitectura propuesta

> **Un solo puente de identidad**, no cinco.

```
Supabase Auth (JWT)
   │
   ├─ AuthSession resource (auth.getState: sesión + perfil + onboarding + elegibilidad)
   │      └─ alimenta: gate de capacidades, rutas protegidas, onboarding
   │
   ├─ setPhotoRuntimeAccessToken(access_token | null)   ← el mismo token
   │      └─ photo.readBlurred / photo.readOriginal
   │
   └─ RPC security definer (auth.uid())                 ← el mismo token
          └─ aceptación legal, moderación, baja
```

Reglas: el token **nunca** se guarda en el `AuthSession` visible (el contrato ya lo dice:
«tokens belong to the Auth adapter»); un solo punto de escritura; `signed_out`,
`SESSION_CHANGED` y `error` lo ponen a `null`; y **el cliente no deriva autoridad** de
nada que venga en el JWT más allá de la identidad.

`accountDeletion.deleted` es el único estado de sesión que aún no tiene representación
(§C): tras una baja, `auth.getState` no puede devolver `eligible` y hoy ese estado no
existe ni en el esquema ni en el contrato.

---

## §G · Diferencial del paquete de moderación contra Legal `R2`

### G.1 Artefactos

| Artefacto | Clasificación | Estado | Motivo |
|---|---|---|---|
| `…_QA_ONLY_SUBSTRATE_R1.sql` | `QA_ONLY` | **AMEND_REQUIRED** | falta `account_holds`/`minor_reviews` y el sujeto de `legal_hold`; `moderation_rollback_snapshot` sin clase |
| `…_QA_ONLY_RPC_R1.sql` | `QA_ONLY` | **AMEND_REQUIRED** | `moderation_open_case_from_report` roto para 3 de 4 tipos de denuncia (§2.3); faltan RPC de menores y el efecto de sanción (§2.4) |
| `…_VERIFIER_R1.sql` | `READ_ONLY_VERIFIER` | **AMEND_REQUIRED** | 21 checks no cubren nada de lo anterior |
| `…_ROLLBACK_R1.sql` | `QA_ONLY` | **AMEND_REQUIRED** | debe revertir también las tablas nuevas |
| `…_LOCAL_TEST_R1.sql` | `TEST_FIXTURE` | **AMEND_REQUIRED** | fixtures de `reports` con valores que el escritor real no produce; faltan casos de menores y de hold |
| `…_QA_IMPLEMENTATION_PLAN_R1.md` | plan | **SUPERSEDED** | sustituido por `…_PLAN_R2.md` |
| `…_BACKEND_PREFLIGHT_R1.md` | informe | `UNCHANGED` | sigue siendo válido |
| `…_PRODUCT_CONTRACT_R1.md`, `…_OWNER_DECISION_PACKET_R1.md`, `…_OWNER_DECISIONS_APPLIED_R1.md`, `…_BACKEND_HANDOFF_R2.md` | contrato | `UNCHANGED` | `D-MOD-01…07` no se reabren |

### G.2 Entidades, una por una

| Entidad | Delta Legal `R2` | Clasificación |
|---|---|---|
| `staff_memberships` | ninguna. Los cinco roles cubren lo que el protocolo de menores necesita como **requisito de rango**, no como rol nuevo | `UNCHANGED` |
| `moderation_cases` | falta sujeto «cuenta/menor»; falta `retention_class` | `AMEND_REQUIRED` |
| `moderation_actions` | `reason_text` libre sin restricción para casos de menor | `AMEND_REQUIRED` |
| `account_sanctions` | no produce efecto (§2.4); mezclaría sanción con medida cautelar | `AMEND_REQUIRED` |
| `moderation_appeals` | 14 días, revisor superior, owner final: **coherente** con `B1`/`B2`. Un cierre por menor **no** es apelable: no es una sanción | `UNCHANGED` (la no-apelabilidad se resuelve en el flujo nuevo) |
| `moderation_audit` | append-only correcto; falta el hecho de acceso a foto | `AMEND_REQUIRED` |
| `moderation_context_access` | 4 h / 24 h, sólo owner: coherente | `UNCHANGED` |
| `archive_overlays` | ocultar ≠ borrar: coherente con `C-17` | `UNCHANGED` |
| `staff_alerts` | `kind` cubre `legal_hold`; falta alerta de menor | `AMEND_REQUIRED` |
| `reports.case_id` | existe; el puente está roto por vocabulario (§2.3) | `AMEND_REQUIRED` |
| `notification_emit` | 3 eventos + 2 categorías; `report_status_changed` canónico y ausente | `UNCHANGED` (llega a 18/21) |
| RPC (24) | ninguna contradice Legal; faltan las de menores y el efecto de acceso | `AMEND_REQUIRED` |

### G.3 Respuesta

```
MODERATION_QA_PACKAGE_STILL_EXECUTABLE = YES_WITH_AMENDMENTS
```

**Sin contradicciones de política.** El paquete no crea plazos, no purga, no cierra
cuentas, no sanciona automáticamente y no toca `D-MOD-06`. Lo que le falta es cobertura
(menores) y un defecto propio (vocabulario de `target_type` + sanción sin efecto).
Como **nada está ejecutado**, enmendar antes de aplicar es más barato que migrar después.

---

## §H · `safety.report` → caso de moderación

```
SAFETY_REPORT_CASE_BRIDGE = MISSING
```

Estado: `safety_report()` inserta en `reports` con estado `received` y **no** crea caso
(`D4`). El puente manual existe (`moderation_open_case_from_report`) pero está roto para
tres de cuatro tipos (§2.3).

### H.1 Diseño exacto

1. **Traducir, no copiar.** Tabla de correspondencia en servidor:
   `opin → opin_post`, `comment → opin_comment`, `message → private_message | public_message`
   **por el subtipo del target** (una denuncia de mensaje debe decir si es privado o de
   sala; hoy `safety_report` no lo sabe y hay que resolverlo antes de la traducción),
   `profile → profile`.
2. **Resolver el autor.** Para contenido, obtener `target_author_profile_id` del objeto
   denunciado; sin él, no hay aviso ni sanción posible.
3. **Transaccional.** `insert case` + `update reports set case_id, status` en la misma
   transacción que ya usa `safety_report`, sin segunda escritura desde el cliente.
4. **Sin identidad del reportero.** El caso sigue sin guardar `reporter_id`; el vínculo es
   `reports.case_id` y `reports` sólo lo lee staff con rango. Nada de la respuesta al
   denunciante puede contener el caso ni el autor.
5. **Idempotente.** `client_mutation_id` ya deduplica el reporte; el caso debe ser
   `unique(reports.case_id)`.
6. **No puede cerrar el circuito sola.** `D-MOD-05 = A`: la apertura del caso es
   automática; **cualquier acción sobre contenido o cuenta sigue siendo humana**.
7. **Política de duplicados.** `D5` sigue abierta: la segunda denuncia del mismo target
   devuelve `REPORT_ALREADY_LINKED`. Decisión de producto pendiente (vincular al caso
   abierto, o abrir caso nuevo con referencia al anterior).

**No se ejecuta.** Es diseño; el cambio sobre `safety_report` es sobre una función viva
y exige su propio gate.

---

## §I · Taxonomía de notificaciones

```
NOTIFICATION_TAXONOMY_21_READY = NO
```

| Concepto | Canónico | QA hoy | Tras el paquete |
|---|---|---|---|
| Eventos | 21 | 15 | **18** |
| Categorías | 9 | 7 | **9** |
| `intent.kind` | 9 | 7 | **9** |

Faltan los tres de soporte (`support_ticket_created`, `support_ticket_updated`,
`support_ticket_closed`), que pertenecen al gate de soporte. **Legal no debe inventar
eventos**: `R-13` sólo exige que los avisos de moderación existan y que la aceptación no
genere aviso; ambas cosas quedan cubiertas con 18/21.

---

## §J · Plan de comprobación de edad en Production (READ_ONLY)

`D-01` prohíbe escribir «no guardamos tu edad» antes de medir. Lo que se sabe **del
árbol** y lo que se sabe **de Production** son cosas distintas:

| Fuente | Hecho |
|---|---|
| Árbol (`supabase/migrations/202608270001_identity_profiles.sql:14`) | existe `age smallint check (age between 18 and 120)` y un interruptor `show_age` |
| Árbol, mismo archivo, línea 8 | `profiles.id references auth.users(id) on delete cascade` |
| QA | `public.profiles` tiene columna `age` numérica (medido) |
| Production | **no medido.** Y nada en el árbol demuestra que el proyecto que atenderá el lanzamiento use esas tablas |

**Entregable:** `V2_PRODUCTION_AGE_READONLY_VERIFIER_R1.sql` — un único `SELECT` sobre
catálogo, sin DDL, sin escrituras, sin leer filas. Responde:

| Pregunta | Cómo |
|---|---|
| ¿Existe `public.profiles`? | `to_regclass` |
| ¿Tiene columna `age`? ¿De qué tipo? ¿Es nullable? | `information_schema.columns` |
| ¿Hay `CHECK` que acote la edad? | `pg_constraint` + `pg_get_constraintdef` |
| ¿Existe `show_age` o equivalente de visibilidad? | `information_schema.columns` |
| ¿Hay funciones que escriban edad? | `pg_proc.prosrc ilike '%age%'` (sólo nombres y coincidencias, sin cuerpos completos) |
| ¿Existe un trigger de alta que copie metadatos? | `pg_trigger` |

**Interpretación del drift:**

| Resultado | Lectura |
|---|---|
| No existe `profiles` | Production no tiene sustrato; la frase sobre edad no puede afirmar nada, ni positivo ni negativo |
| `profiles` sin `age` | «No guardamos la edad» es escribible **después** de confirmar que ningún otro esquema la guarda (Firebase incluido) |
| `profiles` con `age` y 0 valores no nulos | se guarda la columna, no el dato: la frase debe decir «no recogemos», no «no guardamos» |
| `profiles` con `age` y valores | la frase está prohibida; hay que corregir el sustrato o el texto |

**Firebase queda fuera de este verificador.** Si Production sirve V1 desde Firebase, la
medición completa lo incluye, y esa lectura necesita autorización explícita del owner
aparte. No se conecta nada aquí.

---

## §K · Clasificación de artefactos

| Artefacto | Clase | Promovible a Production |
|---|---|---|
| `…_QA_ONLY_SUBSTRATE_R1.sql` | `QA_ONLY` | **no** |
| `…_QA_ONLY_RPC_R1.sql` | `QA_ONLY` | **no** |
| `…_ROLLBACK_R1.sql` | `QA_ONLY` | **no** |
| `…_LOCAL_TEST_R1.sql` | `TEST_FIXTURE` | **no** |
| `…_VERIFIER_R1.sql` | `READ_ONLY_VERIFIER` | sí (no muta nada) |
| `V2_RECONCILIATION_QA_READONLY_VERIFIER_R1.sql` | `READ_ONLY_VERIFIER` | sí |
| `V2_PRODUCTION_AGE_READONLY_VERIFIER_R1.sql` | `READ_ONLY_VERIFIER` | sí, con autorización del owner |
| `…_QA_IMPLEMENTATION_PLAN_R1.md` | plan | `SUPERSEDED` por `R2` |
| `…_QA_IMPLEMENTATION_PLAN_R2.md` | plan | no es código |

```
PRODUCTION_CANDIDATE = NINGUNO
```

---

## §L · Entregables y siguiente paso

| # | Documento |
|---|---|
| 1 | este informe |
| 2 | `V2_MODERATION_SUPERVISOR_STAFF_QA_IMPLEMENTATION_PLAN_R2.md` — enmiendas exactas |
| 3 | `V2_LEGAL_BACKEND_IMPLEMENTATION_MAP_R1.md` — los 22 requisitos contra el sustrato real |
| 4 | `V2_RECONCILIATION_QA_READONLY_VERIFIER_R1.sql` + `V2_PRODUCTION_AGE_READONLY_VERIFIER_R1.sql` |

**Orden de trabajo que se desprende, y que nadie debe invertir:**

1. Decisión del owner: rango que confirma un menor (§A.5).
2. `R-09` borrado físico (sin él, ni menores ni baja pueden prometer nada).
3. Enmiendas del plan `R2` al paquete de moderación → aplicar en QA → 21+ checks.
4. Puente `safety.report → caso` (§H) en su propio gate.
5. `auth.getState` + puente de sesión único (§F).
6. Recibos por documento (§E) y `R-03`.
7. Purga por clase (§B) — sólo con plazos aprobados por revisión jurídica.

---

## Veredicto

```
V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_READY
```

El paquete de moderación **sigue siendo ejecutable sin contradicciones de política** y
con enmiendas acotadas. La reconciliación deja tres cosas dichas que ningún documento
anterior juntaba:

1. **El paquete no tiene superficie en el contrato V2**: 24 RPC que hoy nadie puede
   llamar porque `capabilities.json` no tiene `moderation.*`.
2. **Dos defectos propios del paquete**: el puente denuncia→caso sólo funciona para
   `profile`, y una sanción no restringe el acceso de nadie.
3. **La política de menores no es implementable todavía**: no por falta de decisión
   —está tomada— sino porque depende de un borrado físico que no existe.

`PRODUCTION_CHANGED = NO` · `SQL_REMOTE_EXECUTED = NO` · `DEPLOY = NO` · `OPIN = HIDDEN` · `ESENCIAS = HIDDEN`

**STOP.**
