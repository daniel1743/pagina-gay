# V2_MODERATION_SUPERVISOR_STAFF_QA_IMPLEMENTATION_PLAN_R2

**Rol:** AGENTE 2 MORADO — SUPABASE / BACKEND / SECURITY / QA
**Sustituye a:** `V2_MODERATION_SUPERVISOR_STAFF_QA_IMPLEMENTATION_PLAN_R1.md` (`SUPERSEDED`)
**Origen:** `V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_PREFLIGHT_R1.md` §G
**Modo:** PLAN · ningún artefacto se modifica ni se ejecuta en este documento.

```
QA_ONLY            = todo lo que aquí se describe
PRODUCTION         = nada
SQL_REMOTO_EJECUTADO = NO
```

---

## §0 · Qué cambia respecto de `R1`

`R1` describía un paquete de moderación coherente **consigo mismo**. `R2` no lo rehace:
lo enmienda en cuatro puntos que el Legal `R2` hizo visibles y en dos defectos que el
propio paquete tenía y que las 70 pruebas locales no podían ver.

| # | Cambio | Artefacto |
|---|---|---|
| `AMD-01` | Traducción de `target_type` denuncia→caso y resolución del autor | RPC |
| `AMD-02` | La sanción debe surtir efecto (`access_restricted`) | RPC + sustrato |
| `AMD-03` | `account_holds`: la medida cautelar deja de ser una sanción | sustrato |
| `AMD-04` | `minor_reviews`: sospecha, confirmación, descarte | sustrato + RPC |
| `AMD-05` | `legal_hold` transversal por sujeto | sustrato |
| `AMD-06` | Clase de retención declarada en cada tabla nueva | sustrato |
| `AMD-07` | `moderation_audit` admite sujeto y hecho de acceso a foto | sustrato |
| `AMD-08` | Alerta de menor en `staff_alerts` | sustrato |
| `AMD-09` | `reason_code` cerrado y `reason_text` prohibido en casos de menor | sustrato + RPC |
| `AMD-10` | Creación de caso sin denuncia (`moderation_open_case`) | RPC |
| `AMD-11` | Verificador: de 21 a 32 checks | verificador |
| `AMD-12` | Rollback y fixtures alineados con lo anterior | rollback + test |
| `AMD-13` | **Propuesta, fuera de este paquete.** `account_holds.profile_id` con `on delete cascade` y `minor_reviews.hold_id` sin `on delete`: hoy el borrado de un menor confirmado falla (`23503`) o destruye el hecho que `D-MOD-06` conserva 24 meses. Nace de `D-LEG-05 = B` | sustrato · ver `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md` §7.2 |

**Lo que no cambia:** las 10 tablas base, el modelo de estados, los 15 valores de
`moderation_actions.action`, el escalón `D-MOD-02 = B`, la apelación de 14 días, la
precedencia de rangos, la política de denegación total con RPC `security definer`, y
`D-MOD-05 = A` (la apertura puede ser automática; **ninguna acción sobre contenido o
cuenta lo es**).

---

## §1 · `AMD-01` — Puente denuncia → caso

### Defecto

```sql
-- hoy (RPC:176-203)
insert into public.moderation_cases
  (reference, target_type, target_id, target_author_profile_id, target_is_historical)
values (v_ref, v_rep.target_type, v_rep.target_id, v_rep.target_user_id, ...)
```

`reports.target_type` (escrito por `safety_report`) ∈ `profile|opin|comment|message`.
`moderation_cases.target_type` ∈ nueve valores del vocabulario de contenido.
**Sólo `profile` cruza.** Un caso desde una denuncia de contenido viola `23514`.
Y `safety_report` sólo rellena `target_user_id` cuando `target_type = 'profile'`, así que
el autor llega nulo en todos los demás casos.

### Cambio

```sql
-- AMD-01a · vocabulario explícito, en un solo lugar
create or replace function public.moderation_case_target_type(p_report_type text)
returns text language sql immutable as $f$
  select case p_report_type
           when 'profile' then 'profile'
           when 'opin'    then 'opin_post'
           when 'comment' then 'opin_comment'
           when 'message' then 'private_message'   -- AMD-01c decide privado/sala
           else null
         end;
$f$;

-- AMD-01b · en moderation_open_case_from_report
select public.moderation_case_target_type(v_rep.target_type) into v_case_target;
if v_case_target is null then
  raise exception 'REPORT_TARGET_TYPE_UNMAPPED: %', v_rep.target_type using errcode = '22023';
end if;

-- AMD-01b · resolver el autor cuando el reporte no lo trae
if v_rep.target_user_id is null then
  v_author := public.moderation_target_author(v_case_target, v_rep.target_id);
end if;
```

`moderation_target_author(type, id)`: `profile` → el propio id; `opin_post` →
`opin_posts.author_profile_id`; `opin_comment` → autor del comentario; `private_message` →
`sender_profile_id`. Debe devolver `NULL` sin lanzar si el objeto ya no existe (el
contenido pudo borrarse mientras la denuncia esperaba triaje) y el caso nace con
`target_author_profile_id = null`, lo que el RPC debe **declarar en su respuesta**
(`"author_resolved": false`) para que el staff lo vea.

### Decisión pendiente que `AMD-01` arrastra

`message` puede ser un mensaje privado o de sala. `safety_report` no lo distingue.
Dos salidas, ambas necesitan owner:

- **`AMD-01c-O`**: añadir `target_subtype` a `reports` (cambio de contrato de escritura).
- **`AMD-01c-B`**: resolverlo en servidor buscando el `target_id` en las dos tablas.

**Recomendación:** `B` para QA (no toca el contrato), `O` antes de Production.

### Impacto en pruebas

El fixture actual inserta reportes con `opin_post`/`historical_post`/`opin_comment`, que
`safety_report` no produce. Debe reescribirse para insertar **lo que el escritor real
inserta** (`opin`, `comment`, `message`, `profile`) y dejar que el puente traduzca. Las
70 pruebas siguen siendo válidas como contrato; cambia el fixture, no la aserción.

---

## §2 · `AMD-02` — Que la sanción surta efecto

### Defecto medido

`moderation_apply_sanction` (RPC:412-492) inserta en `account_sanctions`, escribe la
acción, marca el caso `actioned`, audita y emite aviso. **No toca
`profiles.access_restricted`** — el único campo que `is_eligible()` consulta para decidir
si alguien puede operar. Resultado: `restrict`, `suspend` y `ban` no restringen, no
suspenden y no banean.

### Cambio

```sql
-- AMD-02a · una sola función con autoridad sobre el interruptor
create or replace function public.apply_access_restriction(
  p_profile_id uuid, p_restricted boolean, p_source_kind text, p_source_id uuid
) returns void language plpgsql security definer
set search_path = public, pg_temp as $f$
begin
  -- regla: queda restringido si CUALQUIER fuente activa lo pide
  update public.profiles p
     set access_restricted = exists (
       select 1 from public.access_restriction_sources s
        where s.profile_id = p.id and s.active)
   where p.id = p_profile_id;
end $f$;

-- AMD-02b · tabla de fuentes (una cuenta puede estar restringida por dos motivos)
create table public.access_restriction_sources (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  source_kind  text not null check (source_kind in ('sanction','preventive_hold')),
  source_id    uuid not null,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  released_at  timestamptz,
  unique (source_kind, source_id)
);
```

`AMD-02` conecta `moderation_apply_sanction` y `moderation_revoke_action` a esta tabla.
**Por qué una tabla de fuentes y no un booleano directo:** una suspensión de 7 días y una
medida cautelar por menor pueden coexistir; liberar una no debe liberar la otra, y liberar
la cautelar **no puede** reactivar a alguien que sigue suspendido.

### Lo que `AMD-02` todavía NO resuelve

**No hay vencimiento.** `account_sanctions.ends_at` existe y nadie lo ejecuta: una
suspensión de 7 días sigue `active` para siempre. Hace falta una de dos cosas, y ninguna
es de este plan:

- un job (`R-11`) que cierre sanciones vencidas y recalcule la restricción, **o**
- que `is_eligible()` evalúe `ends_at` en el momento de la consulta.

**Recomendación:** la segunda, porque no depende de un planificador. Se declara aquí
como trabajo pendiente, no como hecho.

---

## §3 · `AMD-03` — `account_holds` (medida cautelar ≠ sanción)

```sql
create table public.account_holds (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  kind           text not null check (kind in ('preventive_minor','preventive_safety')),
  state          text not null default 'active' check (state in ('active','released','expired')),
  reason_code    text not null check (reason_code in ('SUSPECTED_MINOR','SAFETY_RISK','OWNER_ORDER')),
  opened_by      uuid not null references public.staff_memberships(id),
  opened_at      timestamptz not null default now(),
  released_by    uuid references public.staff_memberships(id),
  released_at    timestamptz,
  reviewed_by    uuid references public.staff_memberships(id),
  review_due_at  timestamptz not null default now() + interval '24 hours',
  case_id        uuid references public.moderation_cases(id),
  constraint account_holds_release_shape check ((state='released') = (released_at is not null)),
  constraint account_holds_open_ended    check (kind <> 'preventive_minor' or review_due_at is not null)
);
```

| Propiedad | Valor |
|---|---|
| Rango para abrir | `moderator`+ (2) — es una medida de contención, no una sanción |
| Rango para liberar | `supervisor`+ (3) |
| Apelable | **no** (no es sanción; se revisa, no se apela) |
| Clase de retención | `R-CLASS-MODERATION` (24 m) |
| Efecto | `access_restriction_sources(source_kind='preventive_hold')` |
| Revisión | `review_due_at` = 24 h; al vencer **no** se libera sola: escala al `owner` (`AMD-08`) |

**Prohibición explícita, escrita en el comentario de la tabla:** `account_holds` **no**
puede usarse para aplicar una sanción encubierta. Una medida cautelar que dure más de lo
que tarda una revisión es una sanción sin garantías.

---

## §4 · `AMD-04` — `minor_reviews`

```sql
create table public.minor_reviews (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  state        text not null default 'suspected'
               check (state in ('suspected','confirmed','dismissed')),
  source       text not null check (source in ('user_report','staff_observation','owner_order')),
  case_id      uuid references public.moderation_cases(id),
  hold_id      uuid references public.account_holds(id),
  opened_by    uuid not null references public.staff_memberships(id),
  opened_at    timestamptz not null default now(),
  reviewed_by  uuid references public.staff_memberships(id),
  decided_at   timestamptz,
  outcome_code text check (outcome_code in ('SUSPECTED_MINOR','MINOR_CONFIRMED','MINOR_DISMISSED')),
  constraint minor_reviews_decision_shape check (
    (state = 'suspected') = (decided_at is null)),
  constraint minor_reviews_two_people check (
    state = 'suspected' or reviewed_by is distinct from opened_by)
);
```

### Las tres RPC

| RPC | Rango | Hace | **No** hace |
|---|---|---|---|
| `moderation_open_minor_review(p_profile_id, p_source, p_case_id?)` | 2 | crea `minor_reviews(state='suspected')` + `account_holds(preventive_minor)` + restricción, en una transacción | no decide nada |
| `moderation_confirm_minor(p_review_id, p_outcome_code)` | **por decidir** (§5) | `state='confirmed'` + cierra la cuenta + encola la baja sin ventana (`R-18`) | no borra: no hay borrador (§D de `R1`) |
| `moderation_dismiss_minor(p_review_id, p_outcome_code)` | 3 | `state='dismissed'` + libera el hold | no sanciona |

**Guardas:**

1. `reviewed_by <> opened_by` — quien sospecha no confirma solo.
2. `AUTOMATED_ACCOUNT_CLOSURE = FORBIDDEN` por construcción: ninguna de las tres se
   ejecuta fuera de una sesión con `auth.uid()` y membresía activa.
3. `CONFIRMED_MINOR_GRACE_PERIOD = NONE`: la baja se encola con `scheduled_for = now()`,
   **no** con los 7 días ordinarios. El parámetro de la ventana es el de
   `account_deletion_requests`, que aún no existe (`R-07`).
4. **`confirm` es un no-op borroso hasta `R-09`.** Encolaría una baja que el sustrato no
   sabe ejecutar. Por eso el plan la marca `BLOCKED_BY_R09` y **no** se incluye en la
   primera aplicación en QA.

### Datos que una revisión de menor no debe guardar

- **No** `birth_date`, **no** documento, **no** el cuerpo del contenido denunciado.
- `outcome_code` cerrado; `reason_code` cerrado (`AMD-09`).
- El hecho administrativo (quién, cuándo, qué código) — que es lo que la auditoría
  necesita — sobrevive incluso cuando el sujeto se elimina, porque `minor_reviews` **no**
  cuelga con `cascade` de `profiles`: usa `on delete set null` sobre `profile_id`
  (`AMD-06`). Es la única tabla del paquete que debe hacerlo, y es deliberado.

---

## §5 · Menores: decisión aplicada y lo que aún falta

> **¿Qué rango confirma un menor confirmado y ordena el cierre de la cuenta?**

**Respondida por el owner el 2026-10-29: `D-LEG-05 = B`.**

```
CONFIRMED_MINOR_CONFIRMATION_AUTHORITY = OWNER_OR_ADMIN
SEPARATION_OF_DUTIES                   = REQUIRED
REVIEW_OPENER_MAY_CONFIRM              = NO
SUPERVISOR                             = investiga y escala · NO confirma
MODERATOR                              = NO confirma
SUPPORT                                = NO confirma
EFFECT                                 = CLOSE_ACCOUNT_AND_DELETE_PERSONAL_DATA
GRACE_PERIOD                           = NONE
```

`AMD-04` deja de estar `BLOCKED_BY_OWNER_DECISION`: pasa a **`DESIGNED`**. Y sigue
**sin escribirse** por dos razones que no son del owner:

1. **`R-09`** — el borrado físico de foto y derivados no existe, así que el efecto
   «borrar datos personales» no se puede cumplir.
2. **`AMD-13`** — hoy el efecto **falla o destruye evidencia**:
   `account_holds.profile_id` es `not null … on delete cascade`, y
   `minor_reviews.hold_id` la referencia **sin `on delete`**. El `cascade` intenta
   borrar una cautelar referenciada → `23503`; y si se forzara, se perdería el
   hecho que `D-MOD-06` manda conservar 24 meses.

Se escribe todo lo demás y se dejan `moderation_open_minor_review` /
`moderation_dismiss_minor` operativas, que ya cubren la contención (suspensión
preventiva). **La confirmación es la única pieza que espera, y ya no espera al
owner.** Registro: `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`.

---

## §6 · `AMD-05` — `legal_hold` transversal

```sql
create table public.legal_holds (
  id             uuid primary key default gen_random_uuid(),
  subject_type   text not null check (subject_type in ('profile','case','content')),
  subject_id     uuid not null,
  state          text not null default 'held' check (state in ('held','released')),
  reason_code    text not null,
  ordered_by     uuid not null references public.staff_memberships(id),
  opened_at      timestamptz not null default now(),
  released_at    timestamptz,
  constraint legal_holds_owner_only_shape check (true),
  constraint legal_holds_unique_active unique (subject_type, subject_id, state)
);

create or replace function public.legal_hold_active(p_subject_type text, p_subject_id uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp as $f$
  select exists (select 1 from public.legal_holds h
                  where h.subject_type = p_subject_type
                    and h.subject_id   = p_subject_id
                    and h.state = 'held');
$f$;
```

`moderation_cases.legal_hold` **se conserva** (es el estado visible del caso y bloquea el
cierre) y pasa a sincronizarse con `legal_holds(subject_type='case')` por trigger. La
columna no se elimina: romper `moderation_close_case` costaría más que mantener dos
representaciones sincronizadas por una única función.

**Regla de uso para el futuro borrador (`R-08`):** consultar `legal_hold_active` por
sujeto **antes** de borrar; si está held, **omitir** a ese sujeto y continuar con el
resto de la baja — no abortar.

Rango: `owner` (5), coherente con `moderation_set_legal_hold`.

---

## §7 · `AMD-06` — Clase de retención declarada

| Tabla | Clase (`D-07 = B`) | Plazo | Purga |
|---|---|---|---|
| `moderation_cases` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `moderation_actions` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `account_sanctions` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `account_holds` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `minor_reviews` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `moderation_appeals` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `staff_memberships` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `moderation_context_access` | `R-CLASS-MODERATION` | 12 m | `R-11` |
| `moderation_audit` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `reports` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `archive_overlays` | `R-CLASS-ARCHIVE` | sin plazo | — |
| `access_restriction_sources` | `R-CLASS-MODERATION` | 24 m | `R-11` |
| `legal_holds` | `R-CLASS-LEGAL_HOLD` | indefinido, prevalece | — |
| `moderation_rollback_snapshot` | `R-CLASS-TECHNICAL` | se vacía al revertir | manual |

Se implementa como **comentario `COMMENT ON TABLE …`** con la clase literal (§`R-20`) y
una vista `retention_class_registry` que las lea del catálogo. **Cero números nuevos.**

---

## §8 · `AMD-07`, `AMD-08`, `AMD-09`, `AMD-10`

| ID | Cambio |
|---|---|
| `AMD-07` | `moderation_audit` añade `subject_type`/`subject_id` nullable, y una acción `photo.read_original` que registra el acceso a una foto original dentro del contexto de un caso. Sin rutas ni bytes: sólo `photo_version_id` y `case_id` |
| `AMD-08` | `staff_alerts.kind` += `minor_review_due`, `minor_confirmed`, `legal_hold_overdue`. Disparadas por `review_due_at` vencido |
| `AMD-09` | `moderation_actions.reason_text` pasa a `check (reason_text is null or length(reason_text) <= 280)` y las RPC de menor **rechazan** `reason_text` no nulo (`MINOR_REASON_TEXT_FORBIDDEN`). El código cerrado es el registro |
| `AMD-10` | `moderation_open_case(p_target_type, p_target_id, p_source, p_reason_code)` — hoy la única puerta es una denuncia, y un indicio observado por staff no puede entrar al sistema. Rango 2, sin reportero, `reference` generada en servidor |

---

## §9 · `AMD-11` — Verificador: 21 → 32 checks

Los 21 actuales se conservan. Se añaden once:

| # | Comprueba |
|---|---|
| 22 | `moderation_case_target_type` mapea los cuatro valores de `safety_report` y devuelve `null` para cualquier otro |
| 23 | Los nueve valores de `moderation_cases.target_type` son alcanzables desde algún escrito real (o están declarados como reservados) |
| 24 | `account_sanctions` insertada por la RPC produce `profiles.access_restricted = true` |
| 25 | `account_holds` activo produce restricción; liberarlo con una sanción activa **no** la retira |
| 26 | Dos fuentes activas → una liberación no deja la cuenta libre |
| 27 | `minor_reviews` rechaza `reviewed_by = opened_by` |
| 28 | `legal_hold_active` coherente con `moderation_cases.legal_hold` en las cuatro transiciones |
| 29 | Ninguna tabla nueva carece de clase declarada (§7) |
| 30 | `moderation_actions` de menor con `reason_text` → rechazo con código cerrado |
| 31 | `moderation_open_case` crea caso sin `reporter_id` y sin `case_id` previo |
| 32 | Lectura de `moderation_audit` y `minor_reviews` por usuario sin membresía → `42501` |

---

## §10 · `AMD-12` — Rollback y fixtures

- **Rollback:** añade `drop table … account_holds, minor_reviews, legal_holds,
  access_restriction_sources` en el orden inverso de dependencias y **restaura**
  `profiles.access_restricted` a su valor previo (no a `false`: puede haber estado a
  `true` por otro camino).
- **Fixtures:** reportes creados con el escritor real; dos casos de menor (sospecha,
  descarte); un caso con `legal_hold`; un caso con dos fuentes de restricción; un caso
  abierto sin denuncia.

---

## §11 · Secuencia de aplicación en QA (y por qué no se invierte)

```
PASO 0  decisión del owner: rango de confirmación de menor          [RESUELTA · D-LEG-05 = B]
PASO 1  aplicar sustrato enmendado (10 tablas + 4 nuevas)           [QA]
PASO 2  aplicar RPC enmendadas (24 + 5)                             [QA]
PASO 3  verificador de 32 checks                                    [QA]
PASO 4  fixtures + pruebas locales en PostgreSQL 17.11 (puerto 55432) [local]
PASO 5  diferencial contra el paquete R1: qué cambió y por qué      [documento]
PASO 6  puente safety.report → caso (§H de R1)                      [gate propio]
PASO 7  superficies de contrato `moderation.*`                      [ingeniería]
```

**`moderation_confirm_minor` no entra en el PASO 2.** Va después de `R-09` certificado, en
su propio gate. Aplicarla antes sería publicar una función que promete un borrado que el
sustrato no hace.

---

## §12 · Clasificación

| Artefacto | Clase | Puede ir a Production |
|---|---|---|
| `…_QA_ONLY_SUBSTRATE_R2.sql` (por generar) | `QA_ONLY` | no |
| `…_QA_ONLY_RPC_R2.sql` (por generar) | `QA_ONLY` | no |
| `…_VERIFIER_R2.sql` (por generar) | `READ_ONLY_VERIFIER` | sí |
| `…_ROLLBACK_R2.sql` (por generar) | `QA_ONLY` | no |
| `…_LOCAL_TEST_R2.sql` (por generar) | `TEST_FIXTURE` | no |

**Ninguno se genera en este gate.** Este documento es el plan; los artefactos `R2` son el
siguiente gate.

---

## Verificación de cierre

```
PAQUETE_R1_APLICADO          = NO
PAQUETE_R2_GENERADO          = NO
ARTEFACTOS_MODIFICADOS       = 0
PRODUCTION_CHANGED           = NO
SQL_REMOTE_EXECUTED          = NO
DEPLOY                       = NO

PLAN_R2 = READY PARA IMPLEMENTACIÓN, con 1 bloqueante del owner (rango de confirmación)
                                y 1 bloqueante técnico (R-09 para confirm_minor)
```

**STOP.**
