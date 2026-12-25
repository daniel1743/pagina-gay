# V2_PHOTO_CLIENT_UPLOAD_RLS_QA_RECONCILIATION_R1

```
GATE        V2_PHOTO_CLIENT_UPLOAD_RLS_QA_RECONCILIATION_R1
MODO        QA READ_ONLY DISCOVERY + STORAGE POLICY CANDIDATE ONLY
TARGET      QA lbabocnkvdxjuddbaarn
PRODUCTION  uvggszuvxdrdbaaedqyr — NO CONTACTADA
FECHA       2026-11-03
RUN         20261103164356
VEREDICTO   PHOTO_CLIENT_UPLOAD_RLS_RECONCILIATION_READY
```

## 1 · Resultado en una frase

El hallazgo `CLIENT_UPLOAD_RLS_ABSENT_IN_QA` es un **falso positivo del
harness anterior**: la RLS del dueño sí existe y el upload real del cliente
funciona (HTTP 200). La petición que falló enviaba `x-upsert: true`, cabecera
que el producto **nunca** usa y que Storage resuelve por la rama UPDATE, para la
que el bucket deliberadamente no concede policy. No hace falta SQL nuevo.

## 2 · Evidencia decisiva

Mismo actor, mismo token, mismo bucket, misma ruta, mismos bytes. La **única**
diferencia es la cabecera:

| Petición | Cabecera | Resultado |
|---|---|---|
| Harness anterior (R1) | `x-upsert: true` | `400` / `403 AccessDenied` — *new row violates row-level security policy* |
| Cliente real (R2) | sin `x-upsert` | **`200`** `{"Key":"profile-original/<uid>/<uuid>/original.jpg", ...}` |

La ruta la emite el servidor (`photo_begin_upload`), tiene 3 segmentos y su
primer segmento es exactamente `auth.uid()`. El cliente real no compone rutas.

## 3 · Matriz ejecutada (18/18 PASS)

| # | Prueba | Observado | Veredicto |
|---|---|---|---|
| R1 | upsert del harness sobre ruta vacía | 400 AccessDenied | reproduce el hallazgo |
| R2 | **upload real del cliente, sin upsert** | **200** | **ALLOW** |
| R3 | reintento idéntico sin upsert | 409 `KeyAlreadyExists` | duplicado, no sobrescritura |
| R4 | upsert sobre objeto existente | 400 AccessDenied | UPDATE no concedido |
| R5 | B escribe en ruta nueva de A | 400 AccessDenied | FOREIGN_USER = DENY |
| R6 | B sobrescribe objeto de A | 400 AccessDenied | FOREIGN_OVERWRITE = DENY |
| R7 | anon (JWT role=anon) escribe | 400 AccessDenied | ANON = DENY |
| R8 | A escribe en `profile-blurred` | 400 AccessDenied | ARBITRARY_BUCKET = DENY |
| R9 | A lee su propio original directo | 400, 0 bytes | SELECT de cliente = DENY |

Buckets: `profile-original` y `profile-blurred` siguen `public=false`.
La policy INSERT no los hace públicos.

## 4 · Causa raíz

`x-upsert: true` hace que Storage intente INSERT … ON CONFLICT UPDATE. El
contrato del bucket concede **sólo INSERT** al dueño en su carpeta; no existe
policy UPDATE (por diseño: el reemplazo es una versión nueva, no un overwrite).
Por eso la rama upsert choca con RLS. El adaptador real lo documenta y evita la
cabecera (`approved/src/v2/photo-ports.ts:264-273`), tratando `409 Duplicate`
como reintento idempotente.

## 5 · ¿Falta la policy?

No. `profile_original_owner_insert` está definida de forma idéntica en tres
artefactos canónicos y su comportamiento coincide en QA:

```sql
create policy profile_original_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'profile-original'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
```

`BLOCK_SHA256 = d1ce2d6bc893117649287f630c65469230e3c0d7b7ff80c97d75da524ee8ef68`

Clasificación: `EXACT_CERTIFIED_POLICY_FOUND`. No se crea candidato nuevo (§
`QA_PHOTO_CLIENT_UPLOAD_STORAGE_POLICY_CANDIDATE.sql`, que no contiene DDL).

## 6 · Límite de este gate

`pg_policies` / `storage.objects` **no son legibles** por ningún canal
disponible (PostgREST: `404 PGRST205`; no hay canal SQL autorizado y no se usó
ninguno). El texto de la policy se acredita por:

1. el artefacto canónico (texto + SHA), y
2. el comportamiento efectivo medido en QA (R1–R9).

El inventario marca `ACTUAL_TEXT = UNREADABLE` allí donde no hay lectura. El
verifier read-only incluido es el instrumento para cerrar esa distancia cuando
MORADO tenga canal SQL.

## 7 · Cambios en QA

Ninguno persistente. Se crearon 2 actores sintéticos, 2 perfiles, 1 versión y 1
objeto; todos se eliminaron por ID/path.

```text
profiles   36 → 36     requests 28 → 28     blocks 0 → 0
versions   66 → 66     events  125 → 125
leftovers  profiles 0 · versions 0 · objects 0 · auth 0
UNRELATED_DATA_UNCHANGED = YES
```

## 8 · Handoff

`HANDOFF_TO_MORADO = NONE_REQUIRED`. No hay DDL que aplicar en QA. Para
Production, la policy ya viaja en el candidato canónico
`preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql`
(bloque con el SHA de arriba). Se entrega opcionalmente el verifier read-only.

El gate `PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED` **no se reabre**. Su
única anotación (`UPLOAD_PATH = service_role_after_client_rls_denied`) queda
explicada: fue limitación del harness, no del producto. La ventana residual de
≤ 30 s de una URL firmada sigue perteneciendo a Reveal V2.1.

## 9 · Salida

```text
GATE                             = V2_PHOTO_CLIENT_UPLOAD_RLS_QA_RECONCILIATION_R1
AUTHENTICATED_UPLOAD_CURRENT     = ALLOW
ANON_UPLOAD_CURRENT              = DENY
FOREIGN_UPLOAD_CURRENT           = DENY
ROOT_CAUSE                       = PRIOR_HARNESS_SENT_X_UPSERT (Storage resuelve por rama UPDATE; el contrato sólo concede INSERT)
CANONICAL_POLICY_FOUND           = YES (EXACT_CERTIFIED_POLICY_FOUND)
CANONICAL_POLICY_SOURCE          = preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql:201-207 (+ copias idénticas en agent2 QA minimal y R4)
CANONICAL_POLICY_SHA256          = d1ce2d6bc893117649287f630c65469230e3c0d7b7ff80c97d75da524ee8ef68
CANDIDATE_REQUIRED               = NO
CANDIDATE                        = NONE (canonical referenciado, no duplicado)
VERIFIER                         = QA_PHOTO_CLIENT_UPLOAD_STORAGE_POLICY_VERIFIER_READONLY.sql
BUCKET_PRIVACY_PRESERVED         = YES
FOREIGN_PATH_PROTECTION          = YES
ANON_PROTECTION                  = YES
QA_CHANGED                       = NO (sintético transitorio eliminado; estado final idéntico)
PRODUCTION_CONTACTED             = NO
PRODUCTION_CHANGED               = NO
SQL_EXECUTED                     = NO
DEPLOY                           = NO
PUSH                             = NO
HANDOFF_TO_MORADO                = NONE_REQUIRED (verifier opcional)
FINAL_VERDICT                    = PHOTO_CLIENT_UPLOAD_RLS_RECONCILIATION_READY
```
