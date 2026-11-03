# V2 · Baja de cuenta — tombstone: paquete técnico de decisión

**Archivo:** `V2_ACCOUNT_DELETION_TOMBSTONE_DECISION_TECHNICAL_PACKET_R1.md`
**Gate:** `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1`
**Decisión que resuelve:** **`D-ACCDEL-03`** — se entrega input técnico, **no se toma**
**Clase:** `DESIGN_ONLY` · **no implementado**
**Fecha:** 2026-10-29

> **NO remote SQL. NO Production mutation. NO deploy.**
> Este documento no implementa nada. Compara dos diseños para que el owner elija
> con los costes a la vista.

---

## §0 · Lo que el owner decide, en una frase

> Cuando alguien pide borrar su cuenta **y tiene historial de moderación**,
> ¿se borra la evidencia junto con la persona (A), o se conserva un registro
> mínimo sin identidad durante 24 meses (B)?

No es una pregunta de implementación. Es una pregunta sobre qué se le debe a
quien presentó una denuncia, a quien fue sancionado y a quien tenga que revisar
una apelación dentro de un año.

---

## §1 · El hecho que cambia la conversación

Medido sobre el esquema real (`profiles` y el paquete de moderación `R2`):

```sql
-- supabase/migrations/202608270001_identity_profiles.sql:7
id uuid primary key references auth.users(id) on delete cascade
```

`profiles.id` **es** el id del usuario de Auth; borrar la identidad de Auth
arrastra el perfil.

Y sobre el perfil hay **dos clases** de tablas hijas, deliberadamente distintas:

| Clase | Tablas | Acción al borrar el perfil |
|---|---|---|
| **CASCADE** | `profile_private_settings`, `user_preferences`, `legal_acceptances`, `onboarding_completions`, `profile_photo_versions`, `access_restriction_sources`, `account_holds`, `moderation_access_prior`, chats, mensajes, posts… | se borran solas |
| **RESTRICT** (sin `on delete`) | `staff_memberships.subject_profile_id` · `moderation_cases.subject_profile_id` · `account_sanctions.profile_id` · `moderation_appeals.appellant_profile_id` | **bloquean el borrado** (`23503`) |
| **SET NULL** | `minor_reviews.profile_id` · `staff_alerts.profile_id` · algunos `actor_id` de chat | ya están pseudonimizadas por diseño |

Consecuencia dura:

> **Hoy, un `delete from profiles where id = …` de una persona con historial de
> moderación no falla por política: falla por clave foránea.**

Es decir: el borrado «literal» (opción A) no es sólo una elección destructiva,
es una operación que **hoy no se puede ejecutar** sin borrar antes las filas de
moderación a mano — y borrarlas a mano es exactamente destruir la evidencia, sin
que quede constancia de haberlo hecho.

Esto no es un defecto del paquete de moderación. Es la decisión de diseño que ya
está escrita en cada tabla: cuatro tablas eligieron `RESTRICT` a propósito. Este
paquete sólo saca esa decisión a la superficie para que el owner la ratifique o
la cambie.

---

## §2 · Opción A — borrado duro sin tombstone

### Qué hace

1. Comprueba `legal_hold_active('profile', <id>)`; si está en `held`, **aborta**.
2. Borra primero las filas de moderación que bloquean (casos, sanciones,
   apelaciones, membresías).
3. Borra `auth.users` → cascada → desaparece el perfil y todo lo CASCADE.

### Impacto por eje

| Eje | Impacto | Severidad |
|---|---|---|
| **FK** | Hay que desarmar 4 tablas RESTRICT a mano. Cada borrado previo es una escritura destructiva sin auditoría (la auditoría también se va). | **alto** |
| **Auditoría** | `moderation_actions`, `moderation_audit`, `staff_alerts` referencian `case_id`; borrar el caso se lleva la cadena entera. Después del borrado, el sistema **no puede responder** «¿por qué se sancionó a esta cuenta?», ni siquiera con un sí/no. | **alto** |
| **Privacidad** | Máxima. No queda nada. Es el único diseño que cumple «borrado» en sentido literal. | ninguno (a favor) |
| **Apelaciones** | Una apelación abierta apunta a `appellant_profile_id` NOT NULL → bloquea el borrado mientras exista. Hay que decidir qué hacer con ella (cerrarla por abandono) **antes** de borrar, y esa decisión queda sin registro. | **alto** |
| **`legal_hold`** | Si se respeta la comprobación, correcto. Si se omite —y es fácil omitirla al hacer borrado manual— se destruye evidencia bajo retención legal. | **crítico si se omite** |
| **Re-identificación** | Ninguna sobre datos del sistema. Pero tampoco hay defensa: una captura de pantalla de una sanción pasa a ser la única prueba que existe. | bajo en sistema |

### Cuándo A es la respuesta correcta

- Si la política del owner es que **el borrado gana siempre** y la evidencia de
  moderación no se conserva más allá de lo inmediato.
- Si el coste de mantener una fila fantasma (soporte, confusión, riesgo de que
  alguien la «reactive») se considera mayor que la pérdida de trazabilidad.

---

## §3 · Opción B — tombstone mínimo pseudonimizado

### Qué hace

Se conserva **una fila** en `profiles` con el mismo `id`, sin identidad, marcada
`state = 'deleted'`, y se destruye todo lo demás:

```
profiles
  id            = <mismo uuid>              ← mantiene válidas las 4 FK RESTRICT
  state         = 'deleted'
  username      = 'deleted_' || left(id::text, 8)   ← único, no adivinable
  display_name  = 'Cuenta eliminada'
  email         = null
  bio           = null
  age           = null
  comuna        = null
  avatar_url    = null
  profile_visible = false
auth.users      = <borrado o neutralizado — ver §3.2>
```

Las tablas CASCADE se vacían solas (`legal_acceptances`,
`profile_photo_versions`, `access_restriction_sources`, `account_holds`,
`moderation_access_prior`…). Las RESTRICT sobreviven con un uuid sin identidad.

### §3.1 · Qué sobrevive y qué no

| Tabla | Sobrevive | Contiene identidad |
|---|---|---|
| `moderation_cases` | **sí** (subject_profile_id → uuid) | `summary`, `reason_text` libres → **revisar** |
| `account_sanctions` | **sí** | `reason_code` cerrado; `reason_text` libre → **revisar** |
| `moderation_appeals` | **sí** | `grounds` libre → **revisar** |
| `moderation_actions` / `moderation_audit` | **sí** | ids y códigos, sin texto libre |
| `minor_reviews` | sí, ya `on delete set null` | no |
| `staff_alerts` | sí, ya `on delete set null` | no |
| `legal_acceptances` | **no** (CASCADE) | — |

### §3.2 · La trampa de `auth.users`

Éste es el punto donde B se rompe si no se dice en voz alta:

`profiles.id` referencia `auth.users(id) on delete cascade`. Para que la fila
tombstone sobreviva **hay que romper esa dependencia**:

```sql
-- cambio estructural en el núcleo de identidad
alter table public.profiles
  drop constraint profiles_id_fkey;
alter table public.profiles
  add constraint profiles_id_auth_fk
  foreign key (id) references auth.users(id) on delete restrict;
```

Sin ese cambio, borrar la identidad de Auth se lleva el tombstone y B colapsa
en A.

Y hay un segundo límite, de Supabase, no nuestro: **`auth.users` no se puede
pseudonimizar por SQL de forma soportada.** Se puede neutralizar (email nulo,
`banned_until` lejano, `encrypted_password` inutilizado) pero la fila permanece.
La única forma de que la identidad deje de existir es borrarla. Por eso:

- B1 (borrar `auth.users`, perfiles desacoplado) → cambio de FK obligatorio.
- B2 (neutralizar `auth.users`, no borrar) → no es un borrado de la identidad
  ante el RGPD; se convierte en «cuenta suspendida sin datos visibles». **No
  recomiendo presentarla como baja.**

### Impacto por eje

| Eje | Impacto | Severidad |
|---|---|---|
| **FK** | Requiere cambiar la FK del núcleo de identidad (`profiles` ↔ `auth.users`). Es un cambio de esquema en la tabla raíz: afecta a los triggers de alta, a `auth.uid()` en políticas RLS y a todo lo que asume «un perfil existe ⟺ existe un usuario de Auth». | **alto, una vez** |
| **Auditoría** | La cadena `caso → acción → sanción → apelación` **se conserva**. Se puede responder «hubo una sanción de 10 días por X el 12 de marzo», sin decir a quién. | a favor |
| **Privacidad** | Buena **si** el uuid no se puede ligar a la persona y **si** se limpian los campos de texto libre. El uuid es un pseudónimo, y un pseudónimo es dato personal cuando existe una clave de re-identificación — que aquí no existe en el sistema. | medio |
| **Apelaciones** | La apelación sobrevive y apunta a un `appellant_profile_id` legítimo, pero **esa persona ya no puede autenticarse**. La apelación queda muerta: hay que decidir explícitamente si se cierra por abandono al ejecutar la baja. | **medio-alto** |
| **`legal_hold`** | Se consulta igual; si está `held`, la baja **no se ejecuta** (un tombstone bajo retención legal es destrucción de datos retenidos). | igual que A |
| **Re-identificación** | **El riesgo real no está en las columnas, está en el texto libre.** `moderation_cases.summary`, `account_sanctions.reason_text` y `moderation_appeals.grounds` contienen frases escritas por personas («el usuario @fulano me llamó…»). Pseudonimizar el uuid y conservar esas frases deja la identidad escrita en prosa. | **alto, y es el factor decisivo** |

### §3.3 · El sub-diseño que B exige y que no se puede ignorar

Para que B sea B de verdad, al ejecutar la baja hay que **redactar el texto
libre** de las filas supervivientes (sustituir por `[redactado por baja de
cuenta]`), y eso:

- No destruye la evidencia administrativa (`reason_code`, fechas, tipo, decisión
  siguen ahí).
- Destruye el relato, que es justo lo que una revisión humana usa para decidir.
- Obliga a que la redacción sea un **paso declarado y auditado**, no un efecto
  lateral.

Si el owner no quiere redactar el texto libre, entonces B no ofrece la
privacidad que promete y es más honesto elegir A.

---

## §4 · Comparación frontal

| Criterio | A · duro | B · tombstone |
|---|---|---|
| Cumple «borrado» en sentido literal | **sí** | no (pseudonimización) |
| Exigible hoy sin cambiar esquema | **no** (FK RESTRICT) | **no** (FK `auth.users`) |
| Conserva trazabilidad de moderación | no | **sí** |
| Permite defender una apelación pasada | no | **sí** |
| Respeta `legal_hold` | sí, si se comprueba | sí, si se comprueba |
| Introduce riesgo de re-identificación | no | sí, vía texto libre (mitigable con redacción) |
| Facilidad de ejecución | manual y destructiva | una transacción, pero tras un cambio de esquema |
| Reversible | no | la fila sí; la identidad no se recupera en ningún caso |

---

## §5 · Lo que este paquete NO decide

1. **No elige A ni B.** `D-ACCDEL-03` sigue abierta.
2. **No implementa** ni la baja ni el tombstone.
3. **No fija** el plazo: los 24 meses vienen de `R-CLASS-MODERATION`, ya
   declarada. La baja ordinaria sigue siendo **7 días** de gracia calculados en
   servidor, decisión ya tomada (`chactivo-accdel-aplicado-r1`).
4. **No resuelve** qué pasa con una apelación abierta cuando su autor se da de
   baja. Es una tercera decisión, más pequeña que A/B y posterior a ella.

---

## §6 · Preguntas que el owner necesita responder

Formuladas para poder contestarse con una letra:

- **D-ACCDEL-03a** — ¿Se conserva evidencia de moderación 24 meses cuando la
  cuenta se elimina? (sí → B · no → A)
- **D-ACCDEL-03b** — Si se conserva, ¿se redacta el texto libre de casos,
  sanciones y apelaciones? (sí → B con privacidad real · no → B débil, A más
  coherente)
- **D-ACCDEL-03c** — ¿Se acepta modificar la FK `profiles.id → auth.users` a
  `on delete restrict`? (sin esto B no existe)
- **D-ACCDEL-03d** — ¿Qué pasa con una apelación abierta cuando su autor se da
  de baja? (cerrar por abandono · decidir sobre el expediente)

---

## §7 · Recomendación técnica (no vinculante)

Si el owner pide una recomendación y no una comparación: **B con redacción**, y
la FK cambiada.

El razonamiento, en una línea: el sistema ya decidió en cuatro tablas que la
evidencia de moderación sobrevive; A obliga a deshacer esa decisión a mano en el
peor momento posible —con una persona esperando que la borres— y sin dejar
rastro de haberlo hecho. B mantiene la decisión y añade el único trabajo que
falta: quitar el nombre de la prosa.

Esto es una opinión técnica, no la decisión. `D-ACCDEL-03` la toma el owner.
