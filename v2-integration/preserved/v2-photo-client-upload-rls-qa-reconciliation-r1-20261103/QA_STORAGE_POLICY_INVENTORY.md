# QA STORAGE POLICY INVENTORY

```
target: QA lbabocnkvdxjuddbaarn
modo: read-only; ningún DDL, ningún SQL ejecutado
```

## 1 · Canal de lectura

| Intento | Resultado |
|---|---|
| `GET /rest/v1/objects` (service_role) | `404 PGRST205` — *Could not find the table 'public.objects'* |
| `GET /rest/v1/pg_policies` (service_role) | `404 PGRST205` — *Could not find the table 'public.pg_policies'* |
| `GET /storage/v1/bucket/profile-original` | 200 — configuración del bucket, **sin policies** |
| Canal SQL (psql / Management API) | no usado: prohibido por el gate y no hay conexión autorizada a QA |

```
ACTUAL_POLICY_TEXT_READABLE = NO
FUENTE_DEL_TEXTO            = artefacto canónico (§ HISTORICAL_POLICY_RECONCILIATION)
PRESENCIA_EN_QA             = inferida por comportamiento (abajo)
```

No se declara "policy ausente" ni "policy presente con texto X" sin marcar cuál
parte es lectura y cuál inferencia.

## 2 · Buckets (lectura directa)

| Bucket | `public` | `file_size_limit` | `allowed_mime_types` |
|---|---|---|---|
| `profile-original` | **false** | 10 485 760 | jpeg, png, webp |
| `profile-blurred` | **false** | 4 194 304 | webp, jpeg |

Una policy INSERT no cambia `public`; ambos siguen privados.

## 3 · Inventario efectivo de policies de cliente

### 3.1 `profile-original`

| Campo | Valor | Origen |
|---|---|---|
| `POLICY_NAME` | `profile_original_owner_insert` | canónico + consistente con comportamiento |
| `COMMAND` | `INSERT` | canónico; R1/R2 sólo difieren en upsert; R4 (UPDATE) denegado |
| `ROLE` | `authenticated` | R2 (JWT role=authenticated) permitido; R7 (role=anon) denegado |
| `USING` | `NULL` (INSERT no usa USING) | semántica de PostgreSQL |
| `WITH_CHECK` | `bucket_id = 'profile-original' and (storage.foldername(name))[1] = auth.uid()::text` | texto canónico; **no leído de pg_policies** |
| `BUCKET_CONDITION` | `bucket_id = 'profile-original'` | canónico; R8 (otro bucket) denegado |
| `OWNER/PATH_CONDITION` | `(storage.foldername(name))[1] = auth.uid()::text` | canónico; R5/R6 (ruta ajena) denegados |

Evidencia de comportamiento:

| Vector | Resultado | Qué prueba |
|---|---|---|
| INSERT propio (`<A>/<uuid>/original.jpg`, sin upsert) | **200** | la policy INSERT del dueño existe y aplica |
| INSERT ajeno (B en ruta de A) | 400 AccessDenied | `foldername[1] = auth.uid()` |
| INSERT anónimo | 400 AccessDenied | rol `authenticated` |
| INSERT en `profile-blurred` | 400 AccessDenied | `bucket_id` |
| SELECT directo del dueño | 400, 0 bytes | no hay policy SELECT de cliente |
| UPDATE vía upsert (objeto existente) | 400 AccessDenied | no hay policy UPDATE de cliente |
| DELETE de cliente | no expuesto en el producto; no hay policy DELETE (el borrado es service_role) | — |

### 3.2 `profile-blurred`

| Campo | Valor | Origen |
|---|---|---|
| Policies de cliente | **ninguna inferida** | R8 denegado; el derivado lo escribe el worker con `service_role` (bypass de RLS) |
| SELECT de cliente | ninguna | la lectura va por `/api/photo/blur`, no por Storage directo |
| UPDATE / DELETE de cliente | ninguna | — |

## 4 · Lo que este inventario NO puede afirmar

- No puede enumerar policies ajenas al dominio de foto que pudieran existir en
  `storage.objects` y no tocar estos buckets: son invisibles sin `pg_policies`.
- No puede probar la **ausencia** de una policy extra permisiva que nunca se
  ejercita en los vectores probados. Los vectores cubren INSERT propio/ajeno/
  anónimo/otro bucket, SELECT propio y UPDATE; no cubren combinaciones exóticas
  (p. ej. un rol custom).
- No puede leer `permissive` (PERMISSIVE/RESTRICTIVE) ni el texto exacto
  deparsado por PostgreSQL.

El verifier read-only incluido cierra estas tres distancias en cuanto exista un
canal SQL autorizado:

```
QA_PHOTO_CLIENT_UPLOAD_STORAGE_POLICY_VERIFIER_READONLY.sql
```

## 5 · Conclusión del inventario

```
BUCKET_PRIVACY_PRESERVED = YES
INSERT_OWNER_POLICY      = PRESENT_BY_BEHAVIOR (texto canónico disponible)
CLIENT_SELECT_POLICY     = ABSENT_BY_BEHAVIOR
CLIENT_UPDATE_POLICY     = ABSENT_BY_BEHAVIOR
CLIENT_DELETE_POLICY     = ABSENT_BY_BEHAVIOR
ANON_WRITE_POLICY        = ABSENT_BY_BEHAVIOR
POLICY_TEXT_READABLE     = NO (canal no disponible; no se ejecutó SQL)
```
