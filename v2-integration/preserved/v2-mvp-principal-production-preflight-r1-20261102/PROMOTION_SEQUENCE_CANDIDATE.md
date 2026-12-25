# PROMOTION SEQUENCE CANDIDATE — sólo documentación

**NO EJECUTAR.** Este archivo describe el orden futuro. No es un SQL candidate,
no se aplicó nada y no autoriza ninguna mutación de Production.

Regla: Production recibirá **clean canonical migrations** derivadas del estado
QA final certificado, no la repetición del historial de scripts QA. Los
fixtures `qa-room-*`, actores desechables y filas de prueba son
`NEVER_PRODUCTION`.

## 0. Precondiciones de ventana

1. Aprobación explícita del owner para crear el paquete de migraciones.
2. Captura read-only del catálogo real de Production:
   `pg_class`, `pg_policies`, `pg_proc`, `pg_constraint`, `pg_indexes`,
   `pg_trigger`, grants de `authenticated`/`anon`/`service_role`.
3. Snapshot de las 10 filas de `rooms` y de las 4 de `profiles`; `messages`
   está vacía (0 filas), lo que simplifica el backfill.
4. Rollback por unidad, probado contra ese snapshot.
5. Ventana separada para la prueba funcional autenticada; este gate no la
   autoriza.

## 1. Orden de migraciones canónicas

### M1 — `rooms` visibilidad

Objetivo: que exista `rooms.is_public` y que sólo `principal` sea pública.

Contenido canónico propuesto:

```sql
alter table public.rooms
  add column if not exists is_public boolean not null default false;

update public.rooms
   set is_public = true
 where id = 'principal';

-- El resto de salas legacy queda activa pero fuera del contrato V2.
-- No se borra ni se desactiva ninguna sala en esta migración.
```

Decisión del owner requerida: confirmar que las otras 9 salas legacy deben
quedar no públicas para V2 (no se eliminan). Si el owner quisiera otra
visibilidad, cambia el `update`, no la estructura.

Verificación pre/post: `is_public` existe; `principal` es `true`; exactamente
una sala tiene `is_active=true and is_public=true`; las 9 legacy siguen
existiendo con `is_active=true` e `is_public=false`.

Rollback: `drop column is_public` sólo si ninguna migración posterior depende
de ella; si ya hay policies, restaurar el snapshot.

### M2 — `messages` procedencia y reply

Objetivo: que el `MESSAGE_SELECT` certificado funcione y que la integridad de
reply sea del servidor.

Contenido canónico propuesto (aditivo):

```sql
alter table public.messages
  add column if not exists legacy_source      text,
  add column if not exists legacy_message_id  text,
  add column if not exists historical_author  jsonb,
  add column if not exists import_batch       text,
  add column if not exists imported_at        timestamptz;

-- Compatibilidad legacy: V1 inserta username; V2 no lo envía.
-- No se borra la columna; se retira la obligación o se le da default.
alter table public.messages alter column username drop not null;
-- alternativa si V1 exige NOT NULL: set default ''

-- FK/trigger de reply misma sala, si el catálogo confirma que faltan.
-- (El adaptador valida, pero el servidor debe imponerlo.)
```

Además, derivado de QA final:

- FK `reply_to_id → messages(id) on delete set null`;
- trigger `r1_messages_reply_same_room` (sin reply cruzado);
- índice `messages_reply_to_idx`;
- constraints de snapshot/legacy sólo si el catálogo confirma que faltan y
  tras validar que no hay filas incompatibles (hoy hay 0 mensajes).

No se añade `client_mutation_id`: la idempotencia es `id = clientId` (PK).

Verificación: columnas presentes; INSERT de V2 no exige `username`; FK/trigger
presentes; `id` sigue siendo PK UUID; `messages` sigue en 0 filas.

Rollback: drop de columnas nuevas y restauración de la obligación `username`
tal como estaba; drop de FK/trigger/índice nuevos.

### M3 — Sustrato de elegibilidad

Objetivo: que `is_eligible(auth.uid())` exista y sea equivalente al QA
certificado, sin Norms.

Unidades canónicas, en orden interno:

1. Columnas de `profiles`: `access_restricted`, `age`,
   `community_policy_accepted_at`, `community_policy_version`,
   `age_rule_version`, `email` (esta última es del ledger de identidad; su
   migración nueva se crea aquí si el owner la incluye).
2. `platform_settings` + versiones `age_rule`, `community_policy`,
   `photo_rules` con los valores aprobados (no inventar versiones).
3. `product_rules` + seed canónico (revision, límites, categorías); no copiar
   fixtures QA.
4. Sustrato de foto (`profile_photo_versions` y RPC foto necesarios para que
   `is_eligible` encuentre `state='ready'`).
5. `onboarding_policy_receipts`, `onboarding_completions` y sus RLS.
6. Funciones `current_age_rule_version`, `current_policy_version`,
   `onboarding_requirement_state`, `onboarding_get_state`,
   `onboarding_accept_policy_age`, `onboarding_complete`, `is_eligible`,
   `app_get_rules`.

Requisito: escribir SQL canónico nuevo a partir del catálogo QA final, **no**
reutilizar `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` ni los scripts
históricos de QA. Cada función debe ser `SECURITY DEFINER`, `search_path` fijo,
y `EXECUTE` sólo para `authenticated`/`service_role`.

Norms **no** entra en M3. Queda como decisión separada; si el owner la exige
antes de promover Principal, M3 se detiene.

Verificación: `is_eligible` existe y devuelve `false` para un perfil sin
onboarding; las tablas/columnas existen; las versiones son las aprobadas; no
hay fixtures.

### M4 — `person_card` y privacidad de perfil

Objetivo: que el adaptador de Principal pueda proyectar autores.

Unidades:

- `person_card(uuid)` canónico, derivado del QA final;
- `profile_privacy`/columnas de privacidad que `person_card` consulte;
- grants `EXECUTE` para `authenticated`/`service_role`;
- verificación de que no expone email, rutas de Storage ni columnas internas.

Dependencia: Profile/People ya certificado en QA (97/97). No se reabre ese
gate; se promueve su sustrato.

### M5 — RLS y grants

Objetivo: que `rooms`, `messages`, `profiles` y onboarding tengan exactamente
las policies/grants certificados.

Contenido:

- `rooms`: `SELECT` a `authenticated`; policy `rooms_select_active`
  (`is_active = true`); sin `INSERT/UPDATE/DELETE` de cliente.
- `messages`: `SELECT`/`INSERT` a `authenticated`; `SELECT` con
  `deleted_at is null` y sala activa/pública; `INSERT` con
  `author_id = auth.uid()`, sin procedencia legacy,
  `is_eligible(auth.uid())`, media permitida y sala activa/pública.
- `profiles`: lectura propia o visible; update limitado a `display_name`;
  `access_restricted`/`email` no escribibles.
- onboarding: recibos no expuestos; RPC `SECURITY DEFINER`.
- `anon`: sin `SELECT`/`INSERT` en `rooms`/`messages` (ya denegado; reafirmar).

Orden obligatorio: M5 después de M1 (is_public), M3 (is_eligible) y M2
(columnas legacy). Aplicar policies antes de esos objetos fallaría.

Verificación: catálogo real leído; `anon` denegado; `authenticated` permitido
sólo en lo certificado; no hay policies permisivas residuales que se sumen.

### M6 — Verificador read-only

Ejecutar `PRODUCTION_VERIFIER_PLAN.md` completo. Sin escrituras. Si falla una
precondición, no se avanza a la prueba funcional.

### M7 — Gate funcional autenticado (ventana separada)

Con autorización explícita nueva:

- actores desechables creados sólo para la prueba;
- `rooms.list`, `rooms.listMessages`, `rooms.send`;
- persistencia y relectura desde otro actor;
- restringido/inelegible denegado;
- actor falsificado denegado;
- idempotencia por `clientId`;
- limpieza total (usuarios, perfiles, fotos, mensajes).

**No** se ejecuta en esta preflight. No se crean fixtures ni usuarios en
Production ahora.

### M8 — Manifiesto / deploy

Fuera de este gate. Sólo después de M6/M7 y con release autorizada.

## 2. Dependencias que deben resolverse antes de M5

```
M1 rooms.is_public
M2 messages.legacy_source/historical_author + username compatibility
M3 eligibility (is_eligible, onboarding, product_rules, photo)
M4 person_card + profile privacy
M5 RLS/grants
M6 verifier
M7 functional gate (autorización separada)
M8 manifest/deploy (fuera de alcance)
```

## 3. Lo que NO se hará

- No copiar las 6 salas `qa-room-*` ni ningún actor/fixture QA.
- No copiar mensajes QA (20 filas) ni usuarios QA.
- No reutilizar el SQL histórico completo de QA como migración.
- No borrar `advisor_sessions`, `tarot_cards` ni objetos ajenos.
- No borrar las 9 salas legacy ni los 4 perfiles existentes.
- No inventar una versión de Norms.
- No aplicar nada en este gate.

## 4. Criterio de salida de la promoción futura

```
PRODUCTION_ROOMS_ACTIVE_PUBLIC = 1 (principal)
PRODUCTION_PRINCIPAL_EXISTS    = true
MESSAGES_SCHEMA_MATCH          = true
IS_ELIGIBLE_PRESENT            = true
PERSON_CARD_PRESENT            = true
RLS_GRANTS_VERIFIED            = true
FUNCTIONAL_CHECKS              = PASS
CLEANUP                        = 0 fixtures
PRODUCTION_CHANGED             = only after explicit window
```
