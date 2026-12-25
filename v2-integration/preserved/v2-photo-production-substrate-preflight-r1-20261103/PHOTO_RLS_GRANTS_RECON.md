# PHOTO RLS / GRANTS RECON

```
medición: 2026-11-03T13:40:28Z
fuente:   ninguna consulta a pg_policies / information_schema
```

## 1. Estado de lectura

Este entorno **no tiene canal SQL** contra QA ni contra Production. PostgREST
no expone `pg_policies`, `pg_class.relrowsecurity`, `information_schema.role_table_grants`
ni `storage.objects`. Por tanto:

| Elemento | QA | Production |
|---|---|---|
| Policies RLS de tablas Photo | `UNREADABLE` | `NOT_APPLICABLE_ABSENT` |
| `relrowsecurity` de tablas Photo | `UNREADABLE` | `NOT_APPLICABLE_ABSENT` |
| Grants de tabla Photo | `UNREADABLE` | `NOT_APPLICABLE_ABSENT` |
| Grants de función Photo | `UNREADABLE` | `NOT_APPLICABLE_ABSENT` |
| Policies de `storage.objects` | `UNREADABLE` | `NOT_APPLICABLE_ABSENT` |
| Grants de `storage.objects` | `UNREADABLE` | `NOT_APPLICABLE_ABSENT` |

Nada de esto se declara aprobado. Es la limitación principal del gate.

En Production el déficit es menor en la práctica: **las tablas no existen**, de
modo que no hay policies que estén mal; simplemente no hay superficie. Lo que
sí importa es que, al promover, las policies se crean con el candidato.

## 2. Lo que sí está certificado: comportamiento

`approved/evidence/photo-upload-processing-r1/evidence.json`
(`V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1`, 26/26 `ok:true`)
mide el efecto observable de la RLS en QA:

| Chequeo | Resultado |
|---|---|
| `ORIGINAL_PRIVATE` | `owner=400 anon=400 unrelated=400` sobre el objeto original |
| `ANON_ORIGINAL_DENIED` | `anon=401` |
| `UNRELATED_ORIGINAL_DENIED` | `message=NOT_AUTHORIZED` |
| `OWNER_ORIGINAL_AUTHORIZED_PATH` | `GET /api/photo/original owner=200 anon=401` |
| `GRANT_CREATED` | `state=granted` |
| `VIEWER_ORIGINAL_WITH_GRANT` | `status=200` sólo con grant vigente |
| `OLD_GRANT_INVALIDATED` | `state=invalidated reason=photo_replaced` |
| `OLD_GRANT_NOT_INHERITED` | `authorize=NOT_AUTHORIZED endpoint=403` |
| `OLD_HANDLE_NOT_SERVED` | handle de versión retirada → `404` |
| `BLUR_CREATED` / `ORIGINAL_AND_BLUR_DIFFER` | derivado distinto del original (15 503 B → 3 204 B, webp) |
| `FAILURE_NO_ORIGINAL_PUBLISHED` | la versión `failed` no se sirve |

No hay en este paquete un test dedicado de invalidación por **bloqueo**. La
invalidación certificada es por reemplazo de versión (`photo_replaced`). El
comportamiento frente a `blocks` debe verificarse antes de prometerlo; la FK
existe en esquema, la prueba no.

Esto es evidencia de **comportamiento**, no de texto de policy. El texto se
reconstruye desde el candidato.

## 3. RLS / grants previstos por el candidato P1

`preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql`
(SHA `82b3c036…9fc2`, **no aplicado**). Patrón declarado:

| Objeto | RLS | `public` / `anon` / `authenticated` | `service_role` |
|---|---|---|---|
| `platform_settings` | enable | `revoke all` | `grant all` |
| `profile_photo_versions` | enable | `revoke all` | `grant all` |
| `photo_reveal_requests` | enable | `revoke all` | `grant all` |
| `photo_reveal_events` | enable | `revoke all` | `grant all` + `usage, select` en la secuencia |
| `photo_get_rules()`, `photo_rules()` | — | `revoke all` de `public`,`anon`; `execute` a `authenticated` | `execute` |
| `photo_begin_upload`, `photo_activate`, `photo_cancel`, `photo_get_operation` | — | `revoke all` de `public`,`anon`; `execute` a `authenticated` | `execute` |
| `photo_set_derivative`, `photo_fail` | — | `revoke all` de `public`,`anon`,`authenticated` | `execute` |
| `photo_operation_vm` | — | `revoke all` de `public`,`anon`,`authenticated` | `execute` |
| `photo_reveal_audit`, `photo_invalidate_on_version_retire`, `photo_invalidate_on_block` | — | `revoke all` | interno |

Política de Storage declarada:

```
create policy profile_original_owner_insert on storage.objects
```

INSERT únicamente, sobre la carpeta del propio `auth.uid()` en
`profile-original`. Sin SELECT, UPDATE ni DELETE para el cliente.
`profile-blurred` sólo lo escribe el worker con `service_role`.

## 4. Delta

| Dimensión | QA | Production |
|---|---|---|
| Policies Photo | `UNREADABLE`, comportamiento certificado | no aplicable (0 tablas) |
| Grants Photo | `UNREADABLE`, comportamiento certificado | no aplicable (0 tablas) |
| Policy de Storage | `UNREADABLE`, comportamiento certificado | **falta** (bucket ausente) |
| Riesgo de sobre-exposición | no medido aquí | cero por ausencia, no por diseño |

## 5. Regla para el verifier futuro

El verifier de Production deberá leer por SQL, en modo read-only:

1. `pg_class.relrowsecurity` para las 4 tablas P1;
2. `pg_policies` filtrado por esas 4 tablas;
3. `has_table_privilege` / `has_function_privilege` para `anon`,
   `authenticated`, `service_role`;
4. `pg_policies` de `storage.objects` filtrado por `profile-original` /
   `profile-blurred`;
5. ausencia de grants a `anon` en toda la superficie Photo.

Hasta que ese canal exista, el estado de RLS/grants en Production queda
**NO VERIFICADO**, no aprobado. Ver `PHOTO_PRODUCTION_VERIFIER_PLAN.md`.
