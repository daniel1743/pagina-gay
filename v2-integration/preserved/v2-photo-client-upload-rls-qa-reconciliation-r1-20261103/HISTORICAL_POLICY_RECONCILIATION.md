# HISTORICAL POLICY RECONCILIATION

```
búsqueda: preserved/**/*.sql + approved/**/*
clasificación: EXACT_CERTIFIED_POLICY_FOUND
```

## 1 · Resultado

Existe una única definición canónica, repetida literalmente en cuatro
artefactos. El bloque de policy tiene **el mismo SHA-256 en los cuatro**:

```
BLOCK_SHA256 = d1ce2d6bc893117649287f630c65469230e3c0d7b7ff80c97d75da524ee8ef68
```

```sql
create policy profile_original_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'profile-original'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
```

| Artefacto | Rol | SHA del archivo |
|---|---|---|
| `preserved/agent1-auth-profile-photo-20261025/migrations/drafts/001_photo_versions_and_storage.sql:69-75` | draft inicial | `27fe5c82b6d9d219116cfc976e603973f7f0e07f62cd3ab1b1f690cb2deb1b78` |
| `preserved/agent2-stage2-qa-minimal-p0-sql-20261027/P0_MINIMAL_SCHEMA_DESIGN_ONLY.sql:525-531` | diseño QA aplicado | `589b7ba5a16b592a6da61f500ff48dc6f4391149d6dd5e92153a734c58f79fc6` |
| `preserved/agent2-stage2-qa-minimal-p0-sql-R4-20261027/P0_MINIMAL_SCHEMA_R4_DESIGN_ONLY.sql:558-564` | revisión QA | `53bbbc117f9ef2bddccc9aeb8a13568fa0b4aba8d41619f6c629b1adf778e96b` |
| `preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql:201-207` | **candidato canónico vigente** (no aplicado) | `82b3c0369008c6c9a651fc19ab21aae34707032eb6cf58192667d179f27a9fc2` |

El candidato P1 además elimina explícitamente una policy de borrado de la era
draft:

```sql
drop policy if exists profile_original_owner_delete on storage.objects;
```

Es decir: el contrato final es **INSERT únicamente**. No se debe reintroducir
DELETE/UPDATE "por comodidad".

## 2 · ¿Estaba ya certificada?

Sí, por comportamiento, en
`V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` (2026-11-02):

| Evidencia | Valor |
|---|---|
| `UPLOAD_STARTED` | `storage write HTTP 200` |
| `PHOTO_UPLOAD_AUTHORIZED` | `photo_begin_upload` 200 → Storage 200 en `<uid>/<uuid>/original.jpg` |
| `ORIGINAL_PRIVATE` | dueño 400 · anónimo 400 · no relacionado 400 |
| `ANON_ORIGINAL_DENIED` | `anon=401` |
| Cleanup | 0 leftovers |

Archivo: `approved/evidence/photo-upload-processing-r1/evidence.json`
(26/26 `ok:true`), y
`V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1.md` §3.

El E2E certificado usa `uploadOriginal()` **sin `x-upsert`**
(`approved/tools/photo-worker/e2e.ts:146-162`). Es el mismo contrato que el
adaptador de cliente (`approved/src/v2/photo-ports.ts:258-276`).

## 3 · ¿Por qué el gate anterior no lo vio?

Porque su harness no reutilizó ninguno de los dos caminos certificados: hizo
HTTP directo y añadió `x-upsert: true`
(`qa_block_grant_invalidation.mjs:188-193`). Esa cabecera activa la rama
UPDATE de Storage, que el contrato no concede. El resultado correcto para esa
petición es 403; el resultado para la petición real es 200 (medido en este
gate, R1 vs R2).

No hubo regresión de QA entre el 2026-11-02 y el 2026-11-03: el bucket, la ruta
y el resultado del cliente real son los mismos.

## 4 · Qué NO se encontró

| Búsqueda | Resultado |
|---|---|
| Policy alternativa con otro nombre para INSERT del dueño | ninguna |
| Policy que conceda `anon` en `profile-original` | ninguna en los artefactos |
| Policy que conceda SELECT de cliente en `profile-original`/`profile-blurred` | ninguna |
| Policy UPDATE de cliente | ninguna |
| Policy DELETE de cliente vigente | ninguna (la draft fue eliminada por el candidato P1) |

## 5 · Decisión

```
CANONICAL_POLICY_FOUND    = YES
CLASIFICACIÓN             = EXACT_CERTIFIED_POLICY_FOUND
CANDIDATE_REQUIRED        = NO
DUPLICAR_POLICY           = NO
```

No se crea un segundo contrato incompatible. El archivo
`QA_PHOTO_CLIENT_UPLOAD_STORAGE_POLICY_CANDIDATE.sql` de este paquete no
contiene DDL: sólo referencia este bloque por ruta y SHA.
