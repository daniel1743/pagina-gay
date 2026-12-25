# PRODUCTION VERIFIER PLAN — sólo lectura

**NO EJECUTAR EN ESTE GATE.** Este plan es para después de una promoción
autorizada. Todo el SQL es `SELECT`; no hay `INSERT`, `UPDATE`, `DELETE`,
`ALTER`, `CREATE`, `DROP` ni llamadas RPC.

Proyecto: `uvggszuvxdrdbaaedqyr`. Ejecutar en el SQL Editor por el owner o por
un canal read-only autorizado, guardando la salida.

## 0. Identidad del proyecto

```sql
select current_database() as database,
       current_setting('request.jwt.claim.ref', true) as jwt_ref,
       current_user as current_role;
```

Esperado: base de Production; `jwt_ref` puede ser nulo en SQL Editor; confirmar
visualmente el proyecto `uvggszuvxdrdbaaedqyr`. No usar `service_role` para
validar RLS.

## 1. Columnas

```sql
select table_name, ordinal_position, column_name, data_type,
       is_nullable, column_default
  from information_schema.columns
 where table_schema = 'public'
   and table_name in ('rooms','messages','profiles')
 order by table_name, ordinal_position;
```

Esperado después de M1/M2/M3:

- `rooms.is_public` existe, `boolean`, `NOT NULL`, default `false`.
- `messages.legacy_source` existe (`text`, nullable).
- `messages.historical_author` existe (`jsonb`, nullable).
- `messages.username` es nullable o tiene default; V2 no lo envía.
- `profiles.access_restricted` existe (`boolean`, default `false`).
- `profiles.email` existe sólo si la unidad de identidad fue aprobada.
- `profiles.age`, `community_policy_accepted_at`,
  `community_policy_version`, `age_rule_version` existen.

## 2. PK, FK, checks y triggers

```sql
select c.relname as table_name,
       con.conname,
       case con.contype
         when 'p' then 'PRIMARY KEY'
         when 'f' then 'FOREIGN KEY'
         when 'u' then 'UNIQUE'
         when 'c' then 'CHECK'
         else con.contype::text
       end as kind,
       pg_get_constraintdef(con.oid) as definition,
       con.convalidated
  from pg_constraint con
  join pg_class c on c.oid = con.conrelid
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in ('rooms','messages','profiles')
 order by c.relname, kind, con.conname;
```

Esperado:

- `messages_pkey` sobre `id`; `id` UUID.
- FK `messages.room_id → rooms(id)`.
- FK `messages.author_id → profiles(id)`.
- FK `messages.reply_to_id → messages(id) ON DELETE SET NULL`.
- Checks de contenido 1..2000 y media consistentes.
- `messages_author_or_snapshot_ck`, `messages_snapshot_shape_ck`,
  `messages_legacy_pair_ck`, `messages_snapshot_requires_legacy_ck` si M2
  replicó la paridad QA.

```sql
select event_object_table, trigger_name, event_manipulation,
       action_timing, action_statement
  from information_schema.triggers
 where trigger_schema = 'public'
   and event_object_table = 'messages';
```

Esperado: trigger de reply misma sala (`r1_messages_reply_same_room` o
equivalente canónico).

## 3. Índices

```sql
select tablename, indexname, indexdef
  from pg_indexes
 where schemaname = 'public'
   and tablename in ('rooms','messages')
 order by tablename, indexname;
```

Esperado como mínimo:

- índice de `rooms` por `id`/PK;
- `messages_room_created_idx`;
- `messages_author_created_idx`;
- `messages_reply_to_idx` (si M2 lo añade);
- índice único legacy de `client_id` puede permanecer; no estorba.

## 4. Policies

```sql
select schemaname, tablename, policyname, permissive, roles,
       cmd, qual, with_check
  from pg_policies
 where schemaname = 'public'
   and tablename in ('rooms','messages','profiles',
                     'onboarding_policy_receipts','onboarding_completions')
 order by tablename, policyname;
```

Esperado:

- `rooms_select_active` con `is_active = true` y `roles` incluyendo
  `authenticated` (no `anon`).
- `messages_select_public` con `deleted_at is null`, sala activa y pública,
  `roles` incluyendo `authenticated`.
- `messages_insert_author` con `author_id = auth.uid()`,
  `is_eligible(auth.uid())`, sin procedencia legacy, sala activa/pública.
- No hay policy permisiva residual que se sume (OR) y anule el filtro.
- `anon` no aparece en los `roles` de `messages`/`rooms`.

## 5. Grants

```sql
select grantee, table_schema, table_name, privilege_type
  from information_schema.role_table_grants
 where table_schema = 'public'
   and table_name in ('rooms','messages','profiles',
                     'onboarding_policy_receipts','onboarding_completions')
 order by table_name, grantee, privilege_type;
```

Esperado:

- `authenticated`: `SELECT` en `rooms`; `SELECT, INSERT` en `messages`;
  `SELECT`/`UPDATE(display_name)` en `profiles`; sin `UPDATE/DELETE` de
  `messages`.
- `anon`: **sin** `SELECT`/`INSERT` en `rooms`/`messages`.
- `service_role`: acceso administrativo, no usado por el cliente.

```sql
select grantee, table_name, column_name, privilege_type
  from information_schema.column_privileges
 where table_schema = 'public'
   and table_name = 'profiles'
 order by grantee, column_name, privilege_type;
```

Esperado: `authenticated` no puede escribir `access_restricted`, `email`,
`community_policy_*` ni `age_rule_version`.

```sql
select grantee, routine_schema, routine_name, privilege_type
  from information_schema.role_routine_grants
 where routine_schema = 'public'
   and routine_name in ('is_eligible','person_card','onboarding_get_state',
                        'onboarding_requirement_state','onboarding_accept_policy_age',
                        'onboarding_complete','current_policy_version',
                        'current_age_rule_version','app_get_rules')
 order by routine_name, grantee, privilege_type;
```

Esperado: `EXECUTE` para `authenticated`/`service_role`; no para `anon`.

## 6. Funciones

```sql
select n.nspname, p.proname,
       pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef as security_definer,
       p.proconfig as proconfig,
       p.provolatile
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('is_eligible','person_card','onboarding_get_state',
                     'onboarding_requirement_state','onboarding_accept_policy_age',
                     'onboarding_complete','current_policy_version',
                     'current_age_rule_version','app_get_rules')
 order by p.proname;
```

Esperado: todas presentes; `security_definer = true`; `proconfig` incluye
`search_path=public` (o el valor canónico aprobado).

## 7. Estado de datos

```sql
select count(*) as rooms_total,
       count(*) filter (where is_active) as rooms_active,
       count(*) filter (where is_active and is_public) as rooms_active_public
  from public.rooms;

select id, name, is_active, is_public
  from public.rooms
 where id = 'principal';

select count(*) as messages_total from public.messages;

select count(*) as profiles_total from public.profiles;
```

Esperado después de M1:

```
rooms_total          = 10 (o el número que el owner apruebe)
rooms_active         = 10 (no se desactivan las legacy)
rooms_active_public  = 1
principal            = { id: 'principal', is_active: true, is_public: true }
messages_total       = 0
profiles_total       = 4 (sin cambios)
```

Si el owner decide desactivar salas legacy, `rooms_active` cambia; lo
importante es `rooms_active_public = 1` y que `principal` exista.

## 8. RLS efectivo (sin autenticar)

El verificador read-only **no** crea usuarios ni inicia sesión. Para comprobar
el efecto de `anon` se puede usar PostgREST con la clave anon, sólo `GET`:

```
GET /rest/v1/rooms?select=id&limit=1        → 401 / 42501 esperado
GET /rest/v1/messages?select=id&limit=1     → 401 / 42501 esperado
```

La prueba `authenticated` (listar, leer, enviar, denegaciones) pertenece a la
ventana funcional M7, con autorización separada y limpieza total.

## 9. Criterio de aprobación

```
COLUMNS_OK           = true
PK_FK_OK             = true
TRIGGER_REPLY_OK     = true
POLICIES_OK          = true
GRANTS_OK            = true
FUNCTIONS_OK         = true
ROOMS_ACTIVE_PUBLIC  = 1
PRINCIPAL_OK         = true
ANON_DENIED          = true
NO_FIXTURES          = true
```

Si cualquiera falla: **STOP**, no se ejecuta M7 ni M8. No se corrige en
caliente.

## 10. Lo que este verificador no hace

- No inserta mensajes.
- No crea usuarios ni actores.
- No modifica salas, perfiles, policies ni grants.
- No llama RPC de escritura.
- No valida la funcionalidad de `rooms.send`; eso requiere M7.
