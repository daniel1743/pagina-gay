# RLS / GRANTS RECON

Fecha: 2026-11-02T22:48Z. Solo `GET`.

## 1. Límite de la medición

Production **no ofrece canal SQL** en este entorno. No se pudo leer:

- `pg_policies` / `pg_policy`;
- `information_schema.role_table_grants` ni `has_table_privilege`;
- `pg_class.relrowsecurity`;
- `pg_constraint`, `pg_indexes`, `pg_trigger`.

Las políticas y grants de Production se describen como
`CATALOG_UNVERIFIED`. Lo único observado en vivo es el comportamiento de la
superficie PostgREST con `anon` y `service_role`. **No se creó ni autenticó
ningún usuario de Production**, por lo que el camino `authenticated` no se
probó.

## 2. Probes observados

| Probe | QA | Production |
|---|---|---|
| `service_role` `GET /rest/v1/rooms` | 200 | 200 |
| `service_role` `GET /rest/v1/messages` | 200 | 200 |
| `anon` `GET /rest/v1/rooms` | **401 / 42501** `permission denied for table rooms` | **401 / 42501** idéntico |
| `anon` `GET /rest/v1/messages` | **401 / 42501** `permission denied for table messages` | **401 / 42501** idéntico |
| `anon` `GET /rest/v1/rooms?select=…is_public` | no aplica | 400 `42703` antes de RLS |
| `authenticated` | certificado en QA con actores desechables | **no probado** |

`anon` está denegado en ambos proyectos; eso es coherente con el hardening de
QA, pero **no demuestra** que las políticas de `authenticated` sean iguales.

## 3. Lo que QA certificó

Estado QA certificado (no reabierto en este gate):

- `rooms`: `SELECT` para `authenticated`; policy `rooms_select_active`
  (`is_active = true`). El adaptador añade el filtro `is_public = true`.
- `messages`:
  - `SELECT` para `authenticated`; policy `messages_select_public`:
    `deleted_at is null` y la sala debe estar activa y pública.
  - `INSERT` para `authenticated`; policy `messages_insert_author`:
    `author_id = auth.uid()`, sin procedencia legacy, `is_eligible(auth.uid())`,
    media sólo en bucket permitido, y sala activa/pública.
  - `REVOKE` de `UPDATE`/`DELETE` de cliente: el soft delete es de app.
- `profiles`: lectura propia o `profile_visible`; escritura limitada a
  `display_name`; `access_restricted` no escribible por el cliente.
- `is_eligible` y `onboarding_*` son `SECURITY DEFINER`, con `EXECUTE` para
  `authenticated`; los recibos no se exponen como tabla al cliente.

Estas definiciones provienen del paquete QA aplicado y de la certificación
`V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` (63/63). No se re-ejecutó ese gate.

## 4. Lo que Production muestra

### `rooms`

- `service_role` puede leer las 10 filas.
- `anon` recibe `42501 permission denied for table rooms`; el hint de
  PostgREST sugiere `GRANT SELECT ... TO anon`, es decir, **no hay grant a
  `anon`** (o RLS lo deniega antes; la respuesta es de permisos).
- El artefacto `supabase/migrations/202608270004_rls_storage_realtime.sql`
  declara una policy `rooms_select_active` con
  `is_active = true and is_public = true`. Esa policy **no puede estar activa
  tal cual** porque `is_public` no existe; la migración no se aplicó de forma
  canónica a esta tabla. No se corrige.
- `authenticated`: sin medir.

### `messages`

- 0 filas; `service_role` lee.
- `anon`: `42501 permission denied for table messages`.
- El artefacto declara `messages_select_public`, `messages_insert_self`,
  `messages_update_self`, `messages_delete_self` con referencias a
  `rooms.is_public`. Esas policies tampoco pueden ser las vigentes si la
  columna falta.
- `authenticated`: sin medir.

### Grants

| Rol | QA | Production |
|---|---|---|
| `anon` SELECT rooms/messages | denegado | denegado (42501 observado) |
| `authenticated` SELECT/INSERT | certificado | **UNKNOWN** |
| `service_role` ALL | presente | presente (lectura observada) |

## 5. Comparación

| Dimensión | Resultado | Motivo |
|---|---|---|
| `RLS_MATCH` | **NO / UNPROVEN** | Producción no tiene `is_public` ni `is_eligible`; las policies QA no pueden ser funcionalmente equivalentes. El texto real de Production no se pudo leer. |
| `GRANTS_MATCH` | **UNKNOWN** | `anon` coincide (denegado); `authenticated` no se probó y los grants reales no se leyeron. |
| `POLICY_TEXT` | **UNKNOWN** | requiere catálogo/SQL read-only. |
| `SECURITY_DEFINER` | **NO** en Production para el contrato | `is_eligible`, `person_card`, onboarding no existen en la superficie RPC. |

## 6. Qué debe hacer el verificador futuro (solo lectura)

1. Leer `pg_class.relrowsecurity` para `rooms`, `messages`, `profiles`.
2. Leer `pg_policies` de esas tablas y comparar con las definiciones QA.
3. Leer `has_table_privilege('authenticated', ...)` y
   `has_column_privilege` para columnas sensibles.
4. Confirmar que `anon` no tiene `SELECT`/`INSERT` en `rooms`/`messages`.
5. Confirmar que `is_eligible`, `person_card` y onboarding son
   `SECURITY DEFINER` con `search_path` fijo y `EXECUTE` sólo para
   `authenticated`/`service_role`.
6. No autenticar usuarios de Production en el verificador read-only; la prueba
   funcional autenticada pertenece a una ventana de promoción separada.

## 7. Clasificación

```
ALREADY_PRESENT          = denegación anon en rooms/messages; service_role lectura
NEEDS_PROMOTION          = policies/grants de rooms/messages/profiles/onboarding
NEEDS_NEW_CANONICAL_MIGRATION = policies que dependen de is_public/is_eligible
BLOCKED_BY_DEPENDENCY    = is_public, is_eligible, person_card, onboarding
DO_NOT_TOUCH             = policies/grants legacy no leídos; no se alteran aquí
```
