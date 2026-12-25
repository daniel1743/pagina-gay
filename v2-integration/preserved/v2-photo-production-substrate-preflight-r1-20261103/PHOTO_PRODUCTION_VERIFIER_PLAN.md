# PHOTO PRODUCTION VERIFIER PLAN

Plan del verificador **de solo lectura** que se ejecutará en Production
*después* de aplicar P1 y *antes* de declarar `P1_VERIFIED`. No se ejecutó.
No se incluye SQL ejecutable aquí: las consultas se entregan como artefacto
separado (`VERIFIER_READ_ONLY.sql`) junto con la migración canónica.

## 1. Restricciones del verificador

- `SELECT` únicamente. Sin `INSERT`, `UPDATE`, `DELETE`, `DDL`, `TRUNCATE`.
- Sin `CREATE TEMP` que escriba catálogo. `WITH` puro está permitido.
- Sin lectura de contenido de fotos ni enumeración de objetos.
- Sin imprimir valores de secretos ni tokens.
- Acotado a objetos Photo: no inspecciona `rooms`, `messages`, `pg_policies`
  generales ni grants generales.
- Un solo rol: el dueño lo ejecuta con un rol de lectura; no con `service_role`
  desde el navegador.

## 2. Checks

Cada check devuelve `ok boolean` y un `detail` sin datos sensibles.

### 2.1 Buckets (Storage)

| ID | Query | Esperado |
|---|---|---|
| `SB1` | `select id, public, file_size_limit, allowed_mime_types from storage.buckets where id in ('profile-original','profile-blurred')` | 2 filas |
| `SB2` | `select bool_and(not public) from storage.buckets where id in (...)` | `true` |
| `SB3` | `profile-original`: `file_size_limit = 10485760` y MIME `⊇ {jpeg,png,webp}` | `true` |
| `SB4` | `profile-blurred`: `file_size_limit = 4194304` y MIME `⊇ {webp,jpeg}` | `true` |
| `SB5` | `select count(*) from pg_policies where schemaname='storage' and tablename='objects' and policyname='profile_original_owner_insert'` | `1` |
| `SB6` | No existe policy que permita `SELECT` a `anon`/`authenticated` en los buckets Photo | `0` |

`SB6` se evalúa con `qual`/`with_check` de la policy, no con una lectura de
objeto.

### 2.2 Esquema

| ID | Query | Esperado |
|---|---|---|
| `SC1` | 4 tablas P1 en `information_schema.tables` (`platform_settings`, `profile_photo_versions`, `photo_reveal_requests`, `photo_reveal_events`) | 4 |
| `SC2` | columnas de `profile_photo_versions` = 15 exactas (ver `PHOTO_SCHEMA_RECON.md` §2) | `true` |
| `SC3` | índices únicos `profile_photo_one_ready`, `profile_photo_one_inflight` existen | 2 |
| `SC4` | constraint `ready_requires_derivative` existe | 1 |
| `SC5` | secuencia `photo_reveal_events_id_seq` existe y `service_role` tiene `usage` | `true` |
| `SC6` | `platform_settings` contiene `photo_rules` revisión `2026-10-28` | 1 fila |

### 2.3 RLS

| ID | Query | Esperado |
|---|---|---|
| `RL1` | `relrowsecurity = true` en las 4 tablas P1 | 4/4 |
| `RL2` | número de policies en las 4 tablas = el declarado por la migración | igual |
| `RL3` | ninguna policy de tabla P1 aplica a `anon` | 0 |
| `RL4` | el cliente `authenticated` no tiene `SELECT` sobre `profile_photo_versions` | `false` en `has_table_privilege` |

### 2.4 Grants

| ID | Query | Esperado |
|---|---|---|
| `GR1` | `has_table_privilege('service_role', t, 'SELECT,INSERT,UPDATE,DELETE')` para las 4 tablas | `true` |
| `GR2` | `has_table_privilege('anon', t, 'SELECT')` para las 4 tablas | `false` |
| `GR3` | `has_table_privilege('authenticated', t, 'SELECT')` para `profile_photo_versions`, `photo_reveal_*` | `false` |
| `GR4` | `has_function_privilege('authenticated', 'photo_begin_upload(int,text)', 'EXECUTE')` | `true` |
| `GR5` | `has_function_privilege('authenticated', 'photo_set_derivative(uuid,text,int)', 'EXECUTE')` | `false` |
| `GR6` | `has_function_privilege('anon', f, 'EXECUTE')` para las 9 RPC P1 | `false` |

`GR4`/`GR5` se ajustan a la firma real del artefacto aplicado; el verificador
no supone firmas.

### 2.5 RPC

| ID | Query | Esperado |
|---|---|---|
| `RP1` | las 9 RPC P1 existen en `pg_proc` (schema `public`) | 9 |
| `RP2` | ninguna RPC P1 depende de `is_eligible` / `person_card` ausentes | `true` |
| `RP3` | `prosecdef = true` en las RPC que tocan tablas P1 | según migración |

### 2.6 Superficie ajena (control de daño)

| ID | Query | Esperado |
|---|---|---|
| `FX1` | `rooms`, `messages`, `advisor_sessions`, `tarot_cards`, `media_objects` sin cambios | sólo lectura de existencia; **no** se inspeccionan |
| `FX2` | `profiles` conserva las columnas existentes | `true` |

`FX1` existe para dejar constancia de que el verificador **no** toca esos
objetos. No se ejecutan consultas sobre ellos.

## 3. Salida

```
P1_VERIFIED = YES   (todos los checks ok)
P1_VERIFIED = NO    (algún check false → rollback según ROLLBACK.sql)
UNREADABLE          (sin canal SQL → no se puede verificar → no se aprueba)
```

## 4. Lo que el verificador no puede probar

- Que un tercero **no** pueda leer el original: requiere un actor real y un
  objeto real. Eso es prueba de comportamiento (QA), no de catálogo.
- Que el worker procese: requiere host real.
- Que la foto llegue a `ready` en Production: requiere Fase B.

El verificador demuestra **configuración**, no **comportamiento**. Ambos son
necesarios; ninguno sustituye al otro.

## 5. Estado

```
VERIFIER_CREATED   = NO
VERIFIER_EXECUTED  = NO
CHANNEL_AVAILABLE  = NO
RESULT             = UNREADABLE (hoy)
```
