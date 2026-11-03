# V2 · Borrado físico de foto y baja de cuenta — diseño de backend

**Archivo:** `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md`
**Clase:** `DESIGN_ONLY` · **NO EJECUTABLE** · no contiene migración
**Origen:** sustrato + RPC del paquete QA `..._R2` (validados en PostgreSQL 17.11)
**Estado:** foto = `READY` (diseño) · baja ordinaria = `READY` (diseño) ·
baja de menor confirmado = `READY` (diseño) — `D-LEG-05 = B` aplicada el
2026-10-29; la implementación espera a `R-09` y a `AMD-13`, no al owner

> Todo el SQL de este documento es **ilustrativo**. Ninguna de estas sentencias
> se ha ejecutado contra QA ni contra Production. No hay un `.sql` entregable
> porque, por diseño, este gate **prepara y no ejecuta**.

---

## §0 · Los cuatro casos y su estado

| Caso | Ventana | Estado del diseño | Bloqueo |
|---|---|---|---|
| Borrado físico de una foto | inmediato | `READY` | ninguno de backend |
| Baja ordinaria de cuenta | 7 días cancelables (`D-ACCDEL-02`) | `READY` | ningún diseño pendiente |
| Baja de **menor confirmado** | **sin ventana** (`D-LEG-04` + `D-LEG-05`) | `READY` (diseño) | `R-09` (borrado físico) + `AMD-13` (dos FK) — **no** el owner |
| `legal_hold` activo | prevalece sobre todo | `READY` | condición de retención, no de tiempo |

Regla que gobierna los cuatro: **la baja nunca borra la evidencia de
moderación antes que la persona.** El orden es siempre
`contenido → identidad → administrativo`, y `legal_hold` puede congelar
cualquiera de los tres.

---

## §1 · Borrado físico de foto — preparado, no ejecutado

### 1.1 · Lo que existe hoy (medido, no supuesto)

| Pieza | Dónde | Estado |
|---|---|---|
| `profile_photo_versions` | `public` | real; `state ∈ pending_upload/processing/ready/failed/retired`, FK `on delete cascade` |
| bucket `profile-original` | Storage | **privado**, sólo en QA (se certificó en `..._QA_BEHAVIORAL_CERTIFICATION_R1`) |
| bucket `profile-blurred` | Storage | existe en QA |
| endpoint de reveal | servidor | implementado y medido; la UI sigue cerrada a propósito |
| autoridad de la foto | `authorize` por petición | `p_viewer_profile_id` sale del token |

Lo que **no** existe y este documento no finge que exista: una RPC que borre
objetos de Storage. Postgres no puede borrar de Storage en una transacción, y
una función `SECURITY DEFINER` que llame a la API de Storage crearía un efecto
externo no reversible dentro de una transacción. Por eso el diseño separa
**marca** (transaccional, en Postgres) de **borrado físico** (efecto externo,
idempotente, reintentable).

### 1.2 · Secuencia en tres fases

```
FASE 1 · MARCA (transacción única, Postgres)
  a. account_holds activo sobre el perfil con kind = 'preventive_minor'
     → ABORT LEGAL_HOLD_ACTIVE (no se borra nada)
  b. legal_holds activo con subject_type = 'profile'
     → ABORT LEGAL_HOLD_ACTIVE
  c. update profile_photo_versions set state = 'retired' where id = ...
     (el estado 'retired' ya existe en el CHECK: no se añade vocabulario)
  d. invalidar los grants de reveal vigentes (no `revoked`: `invalidated`,
     que es el verbo que la QA de conducta certificó)
  e. insert en moderation_audit (subject_type='profile_photo', subject_id=...)
  COMMIT
FASE 2 · BORRADO FÍSICO (fuera de transacción, idempotente)
  delete storage.objects where bucket_id in ('profile-original','profile-blurred')
                            and name = <path de esa versión>
  borrar 0 objetos = éxito (ya estaba borrado); borrar >1 = anomalía, alerta
FASE 3 · LIQUIDACIÓN (transacción)
  update profile_photo_versions set state = 'deleted'  ← NO usar: no está en el CHECK
FASE 3 (correcta)
  delete from profile_photo_versions where id = ... and state = 'retired'
  insert en moderation_audit con el resultado físico
```

**Por qué dos transacciones y no una:** si FASE 1 confirma y FASE 2 falla
(red, Storage caído), el estado queda en `retired` —la foto ya no es visible ni
revelable— y el objeto huérfano es recuperable por reintento. Al revés sería
peor: un objeto borrado sin marca deja una fila `ready` que apunta a la nada.

**Idempotencia:** la clave es `(version_id)`. Repetir el procedimiento completo
no cambia el resultado: `retired` es idempotente, `delete … and state='retired'`
devuelve 0 filas la segunda vez, y el `delete` de Storage tolera ausencia.

### 1.3 · Contrato de la operación (para el backend, no para el frontend)

```
nombre:        photo_delete_version
entrada:       p_version_id uuid
precondición:  el actor es el dueño del perfil, o staff con rank >= 3
efecto:        las tres fases
fallos:        FORBIDDEN · PHOTO_VERSION_NOT_FOUND · PHOTO_VERSION_NOT_READY
               · LEGAL_HOLD_ACTIVE · PHOTO_DELETE_PARTIAL (FASE 2)
```

`PHOTO_DELETE_PARTIAL` **no** es un error de la persona: es el estado honesto
«marcada, no borrada». La UI debe decir «se está eliminando», no «error».

### 1.4 · Lo que este gate NO hace

- No borra ningún objeto real. Ni en QA.
- No crea la RPC ni el endpoint de Storage.
- No cambia `profile_photo_versions`: `retired` y `failed` ya existían.
- No decide qué pasa con las fotos de un perfil ya dado de baja — ver §4.

---

## §2 · Baja ordinaria — 7 días, cancelable

El modelo de estado **ya está decidido** en
`V2_ACCOUNT_DELETION_BACKEND_HANDOFF_REQUIREMENTS_R1.md` §3 y no se reabre aquí:

```
status:       'active' | 'pending_deletion' | 'deleted'
requestedAt   timestamptz null
scheduledFor  timestamptz null   -- = requestedAt + 7×24 h, calculado en servidor
cancelledAt   timestamptz null   -- auditoría; no se limpia al volver a active
```

Lo que este diseño **añade** es cómo el paquete de moderación se relaciona con
esa baja, que es justo lo que faltaba:

| Situación | Qué hace la baja |
|---|---|
| sanción activa (`restrict`/`suspend`) | **no** bloquea la baja; la persona sigue pudiendo irse |
| `ban` activo | **no** bloquea la baja; el cierre por sanción y el cierre por la persona son estados distintos |
| `legal_hold` activo | `execute` no corre; `status` sigue `pending_deletion` con `scheduledFor` vencido; **no se inventa fecha nueva** |
| `account_holds` con `preventive_minor` | `execute` no corre; el frontend muestra revisión en curso, sin detalles de moderación |
| revisión de menor `suspected` abierta | `execute` no corre hasta que se resuelva (§3) |

**Nunca una baja silenciosa.** Si `execute` no puede correr por hold, escribe en
`moderation_audit` y emite una alerta `legal_hold_overdue` si la fecha venció.
Una baja que se queda pendiente para siempre sin que nadie lo sepa es el peor
resultado posible.

### 2.1 · Qué se borra y qué no, por clase de retención

| Clase | Tabla/objeto | En la baja ordinaria |
|---|---|---|
| `R-CLASS-IDENTITY` | `profiles`, `profile_photo_versions` + Storage | **se borra** al vencer la ventana |
| `R-CLASS-CONTENT` | contenido publicado | se borra o se anonimiza según `D-07` (**PENDING**) |
| `R-CLASS-TECHNICAL` | logs, sesiones | se borra |
| `R-CLASS-SUPPORT` | tickets | plazo **no decidido** → se conserva con identidad seudonimizada |
| `R-CLASS-MODERATION` | `moderation_cases`, `account_sanctions`, `moderation_appeals`, `moderation_audit`, `staff_memberships` | **se conserva 24 meses** (`R-11`), con el `profile_id` que la FK deje |
| `R-CLASS-LEGAL_HOLD` | `legal_holds` | prevalece; `period = indefinido` |
| `R-CLASS-HISTORICAL` | archivo | **se conserva**; la autoría histórica ya es anónima en la práctica |

Efecto colateral que hay que decidir antes de implementar: `moderation_cases`
tiene FK a `profiles`. Si la baja borra el perfil (cascade), **se lleva la
evidencia de moderación por delante** y con ella el motivo de una sanción que
quizá otro expediente necesita. El diseño propone **no** cascade-ar desde
`profiles` hacia las tablas de moderación: se conservan con `target_id` como
uuid huérfano declarado —que es exactamente lo que ya hace `minor_reviews`, con
`on delete set null`— y la baja escribe un tombstone antes de borrar.

> **Decisión del owner requerida (no de este gate):** ¿la baja borra el perfil
> o lo deja como tombstone para sostener la evidencia de moderación 24 meses?
> Sin respuesta, la implementación de `execute` queda bloqueada aunque el diseño
> esté listo. Se registra como `D-ACCDEL-03`.

---

## §3 · Menor confirmado — sin ventana, **bloqueado**

El flujo hasta la confirmación **sí** está diseñado y ya vive en el paquete R2:

```
sospecha
  → moderation_open_minor_review(profile, source, case, reason_code)
      · account_holds(kind='preventive_minor', review_due_at = now() + 24h)
      · minor_reviews(state='suspected')
      · staff_alert('minor_review_due')
      · moderation_audit
  → revisión humana (dos personas distintas, CHECK ya aplicado)
  → descartar:  moderation_dismiss_minor(review, outcome_code)   [rank 3]
                libera el hold, no borra nada
  → confirmar:  `owner` o `admin`, nunca quien abrió la revisión   [D-LEG-05 = B]
                efecto: cerrar la cuenta y borrar datos personales, sin ventana
                estado: DISEÑADO — no se escribe aquí (espera R-09 + AMD-13)
```

`CONFIRM_MINOR_AND_DELETE = DESIGNED_BY_D-LEG-05_B` ·
`IMPLEMENTED = NO` · `BLOCKED_BY_R-09_AND_AMD-13` (técnico, no del owner).
Registro de la decisión: `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`.

Las tres preguntas que este documento dejaba abiertas **quedaron resueltas así**:

1. **El rango** — no se inventa y sigue sin inventarse: la regla de edad se
   atestigua, no se verifica, y la app no guarda fecha de nacimiento (`D-01 = A`).
   Se confirma el **hecho administrativo**, no una edad medida.
2. **El efecto** — `CLOSE_ACCOUNT_AND_DELETE_PERSONAL_DATA`, con
   `GRACE_PERIOD = NONE` (`D-LEG-05`, coherente con `D-LEG-04 = C+A`). Ni
   tombstone de cuenta ni baja diferida: la ventana de 7 días de
   `D-ACCDEL-02` **no** aplica a este caso.
3. **El alcance** — la cuenta y sus datos personales, **sí**; el contenido
   publicado queda en `LC-02` (revisión jurídica) y **no** se decide por
   inferencia. El hecho de la confirmación se conserva 24 meses en
   `R-CLASS-MODERATION` con `profile_id` nulo.

Lo único decidible hoy, y que el paquete ya cumple: **la medida entre la
sospecha y la confirmación es cautelar, no sancionadora**. `account_holds` es
una tabla separada de `account_sanctions` precisamente para que no pueda
confundirse, y el comentario de la tabla lo dice: «Prohibido usarla como
sanción encubierta: una medida cautelar que dure más que su revisión es una
sanción sin garantías».

---

## §4 · `legal_hold` — la regla que gana siempre

Tres sujetos admitidos por el CHECK del paquete y validados en el test local:
`profile`, `case`, `content`. El cuarto que la foto necesitaría —
`storage_object`— **está fuera del CHECK actual** y no se añade aquí (ver §6).

Orden de precedencia, sin excepciones:

```
legal_hold activo  >  baja de cuenta  >  borrado de foto  >  purga por retención
```

Consecuencias verificables, no declarativas:

- `moderation_close_case` falla con `LEGAL_HOLD_ACTIVE` — ya probado en el
  test local (bloque D).
- `moderation_set_overlay` no puede pasar de `archival_hidden` a borrado:
  overlay oculta, nunca borra. Ya probado (bloque I).
- `execute` de baja comprueba `legal_holds` **y** `account_holds` antes de
  tocar nada.
- La revocación de un hold es `owner`-only y deja fila en `moderation_audit`.

Un `legal_hold` no tiene plazo. `retention_classes` lo marca con
`period = 'indefinido'` y `precedence = 1`, y ese `1` es el que el purgador
debe consultar antes de cualquier otra clase.

---

## §5 · Plan de verificación en QA (cuando se implemente)

No ejecutado. Criterios que el test tendrá que cumplir, con la misma regla que
el paquete R2: **invocar el sistema real, nunca insertar el estado final**.

| # | Comprobación | Criterio |
|---|---|---|
| F1 | Borrado de foto por el dueño | `state = 'retired'` inmediato; `ready` ya no aparece en `onboarding_requirement_state` |
| F2 | Reveal vigente tras el borrado | `invalidated`, nunca `revoked`; un tercero recibe `FORBIDDEN` |
| F3 | Repetir el borrado | 0 errores, 0 filas nuevas de auditoría duplicada |
| F4 | Borrado con `legal_hold` | `LEGAL_HOLD_ACTIVE`, y `state` sigue `ready` |
| F5 | Baja: dos `request` seguidos | **mismo** `scheduledFor`, error distinto = 0 |
| F6 | Baja: `scheduledFor − requestedAt` | exactamente 7×24 h en UTC, medido en servidor |
| F7 | `cancel` en `scheduledFor − 1 s` / `+ 1 s` | éxito / `CONFLICT` |
| F8 | Baja con `legal_hold` | `execute` no corre; `scheduledFor` vencido pero intacto |
| F9 | Evidencia de moderación tras la baja | 0 filas de `moderation_*` borradas por cascade |
| F10 | `confirm_minor` | **0 funciones que coincidan**; verificado en C07 del verifier |

F1–F3 requieren un objeto **real** en Storage de QA. Como este gate no tiene
canal SQL remoto ni puede subir objetos, eso queda para la ejecución del paquete
en QA, no para aquí.

---

## §6 · Huecos declarados (no defectos ocultos)

1. **`legal_holds.subject_type` no admite `storage_object`.** El CHECK actual es
   `profile|case|content`. Congelar un objeto de Storage concreto exige ampliar
   el CHECK — cambio de una línea en el sustrato, **no aplicado** porque este
   gate no reabre R2 ya validado. Se registra para R3.
2. **`moderation_audit.subject_type`** acepta vocabulario libre con longitud
   acotada, no un CHECK cerrado. Permite `profile_photo` sin migración, pero
   también permite un typo. Decisión consciente: la auditoría no debe fallar
   porque un nuevo tipo de sujeto no estaba previsto.
3. **FK de `moderation_cases.profile`** frente a la baja de cuenta (§2.1) —
   `D-ACCDEL-03`, del owner.
4. **Plazos de `R-CLASS-PRIVACY`**: sólo `R-CLASS-MODERATION` (24 m) tiene
   número aprobado. Todo lo demás se conserva sin plazo declarado y **no se
   purga**. «No inventar plazos» es la regla.

---

## §7 · Resumen ejecutable

```
PHOTO_PHYSICAL_DELETION_DESIGN      = READY
ORDINARY_ACCOUNT_DELETION_DESIGN    = READY
SUSPECTED_MINOR_FLOW                = READY   (diseñado e implementado en R2)
CONFIRMED_MINOR_IRREVERSIBLE_ACTION = DESIGNED_BY_D-LEG-05_B
CONFIRMED_MINOR_CONFIRMATION       = OWNER_OR_ADMIN
CONFIRMED_MINOR_CONFIRM_IMPLEMENTED = NO   (espera R-09 + AMD-13)
OBJECT_DELETED                      = NO      (ni en QA)
REMOTE_SQL_EXECUTED                 = NO
PRODUCTION_CHANGED                  = NO
```

**Bloqueos antes de implementar la baja de menor confirmado:** `R-09` (borrado
físico de foto y derivados), `AMD-13` (las dos FK que hoy impiden el efecto) y
`LC-02`/`LC-05` (revisión jurídica: alcance del borrado y necesidad de los
`legal_hold`). **Ninguno es una decisión del owner**; `D-LEG-05` está cerrada.
`D-ACCDEL-03` sigue siendo `TECHNICAL_DERIVATION` y no se pregunta.
