# PHOTO P1 · STORAGE CONFIG

```
target:   uvggszuvxdrdbaaedqyr
aplicado: NO
fuente:   PHOTO_P1_CANONICAL_CANDIDATE.sql §1 y §4
```

## 1. Configuración exigida

### `profile-original`

| Campo | Valor |
|---|---|
| `public` | `false` |
| `file_size_limit` | `10485760` (10 MiB) |
| `allowed_mime_types` | `image/jpeg`, `image/png`, `image/webp` |

### `profile-blurred`

| Campo | Valor |
|---|---|
| `public` | `false` |
| `file_size_limit` | `4194304` (4 MiB) |
| `allowed_mime_types` | `image/webp`, `image/jpeg` |

Los cuatro valores son obligatorios. Un bucket público o con un límite mayor es
un fallo de configuración, no una variante aceptable.

## 2. Cómo se crean

Se crean en la **misma transacción** que el esquema:

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-original', 'profile-original', false, 10485760,
   array['image/jpeg','image/png','image/webp']),
  ('profile-blurred',  'profile-blurred',  false,  4194304,
   array['image/webp','image/jpeg']);
```

Motivo: dejar el Storage fuera del SQL obligaría a reproducir la configuración
a mano en la consola, y la configuración manual no queda versionada ni
verificable. Aquí el bucket y su límite nacen juntos o no nacen.

## 3. Fail-closed

| Situación | Comportamiento |
|---|---|
| Ya existe un bucket de Photo | `PHOTO_ABORT[already-applied]` antes de cualquier DDL |
| Falta `user-media` (marcador de Production) | `PHOTO_ABORT[target]` |
| Un bucket queda público o con otro límite | la postcondición falla y **toda** la transacción revierte |
| Falta la policy INSERT | la postcondición falla y revierte |

No hay "reparación" automática de un bucket mal configurado: se aborta y decide
el dueño. Reaplicar a ciegas podría cambiar límites sobre datos ya subidos.

## 4. Acceso

| Actor | `profile-original` | `profile-blurred` |
|---|---|---|
| `service_role` | lectura/escritura (worker y backend) | escritura del derivado |
| `authenticated` | **INSERT** sólo en `profile-original/<auth.uid()>/…` | ninguno |
| `anon` | ninguno | ninguno |

Policy única:

```sql
create policy profile_original_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'profile-original'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
```

No se crea policy de `SELECT`, `UPDATE` ni `DELETE`. El cliente nunca lista ni
descarga el original por Storage; la lectura autorizada pasa por el backend.

## 5. Verificación (sólo lectura)

```sql
select id, public, file_size_limit, allowed_mime_types
  from storage.buckets
 where id in ('profile-original','profile-blurred');
```

Esperado: 2 filas, `public = false`, límites exactos, MIME que contienen los
requeridos. El verifier completo añade `SB1`–`SB7`.

## 6. `user-media` — DO_NOT_TOUCH

`user-media` existe en Production desde antes y pertenece a otro frente.
Este paquete:

- no lo modifica;
- no lo reutiliza para fotos;
- no le cambia límites ni MIME;
- no le añade policies.

Su única función aquí es servir de marcador de que la conexión apunta a
Production. Si desapareciera, la migración y el rollback abortan.

## 7. Lo que no puede probarse desde aquí

Que un tercero reciba `403` al pedir el original. Eso requiere un actor real y
un objeto real; es la fase P1G (E2E de Production), no una consulta de catálogo.
En QA ese comportamiento está certificado (`ORIGINAL_PRIVATE`,
`ANON_ORIGINAL_DENIED`, `UNRELATED_ORIGINAL_DENIED`).
