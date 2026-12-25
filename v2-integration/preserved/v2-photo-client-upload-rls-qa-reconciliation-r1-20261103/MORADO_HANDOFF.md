# MORADO HANDOFF

```
origen: V2_PHOTO_CLIENT_UPLOAD_RLS_QA_RECONCILIATION_R1
destino: MORADO (canal SQL / promoción)
estado: NONE_REQUIRED para QA
```

## 1 · Qué NO hay que hacer

| Acción | Estado |
|---|---|
| Crear una policy nueva en QA | **NO** — la canónica existe y funciona |
| Aplicar el archivo `..._CANDIDATE.sql` de este paquete | **NO** — no contiene DDL; es un puntero |
| Añadir UPDATE para que funcione `x-upsert` | **NO** — el producto no usa upsert |
| Añadir SELECT/DELETE de cliente | **NO** — no forman parte del contrato |
| Tocar `profile-blurred` para el cliente | **NO** — sólo lo escribe el worker |
| Aplicar algo a Production en este gate | **NO** — prohibido |

## 2 · Qué sí puede hacer MORADO (cuando tenga canal SQL read-only)

Ejecutar, en QA, el verifier:

```
preserved/v2-photo-client-upload-rls-qa-reconciliation-r1-20261103/
  QA_PHOTO_CLIENT_UPLOAD_STORAGE_POLICY_VERIFIER_READONLY.sql
```

Once comprobaciones; se espera **PASS en las once**. El anexo final lista el
texto real de las policies que tocan `profile-original` / `profile-blurred`.
Si ese anexo muestra una policy extra que el verifier no contempla, reportarla
antes de tocar nada.

Resultado esperado del anexo (una única policy de cliente):

```
profile_original_owner_insert | PERMISSIVE | {authenticated} | INSERT | NULL |
  (bucket_id = 'profile-original'::text)
  AND ((storage.foldername(name))[1] = (auth.uid())::text)
```

## 3 · Promoción a Production

El candidato canónico de promoción **ya contiene** la policy:

```
preserved/v2-photo-production-promotion-preflight-r1-20261102/
  PHOTO_CORE_PRODUCTION_CANDIDATE.sql:201-207
file_sha256  = 82b3c0369008c6c9a651fc19ab21aae34707032eb6cf58192667d179f27a9fc2
block_sha256 = d1ce2d6bc893117649287f630c65469230e3c0d7b7ff80c97d75da524ee8ef68
```

MORADO **no** debe crear un bloque nuevo ni copiar el texto desde este paquete:
debe tomar el bloque del candidato canónico. Duplicarlo aquí crearía un segundo
contrato.

Orden de promoción (sin cambios respecto al gate P1): buckets → policy INSERT →
tablas/funciones → verificación read-only → smoke de upload con actor sintético
→ limpieza.

## 4 · Evidencia para el registro

| Hecho | Valor |
|---|---|
| Upload real del cliente en QA | HTTP 200 |
| Causa del hallazgo anterior | `x-upsert: true` en el harness |
| Policy canónica | `profile_original_owner_insert` (INSERT, authenticated) |
| Buckets privados | sí |
| Anon / ajeno / otro bucket | denegados |
| Cambios en QA | ninguno persistente |
| SQL ejecutado en este gate | ninguno |

## 5 · Qué debe quedar abierto

- La ventana de ≤ 30 s de una URL firmada ya emitida pertenece a **Reveal
  V2.1**, no a este gate.
- El gate `PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED` no se reabre.
- El worker host sigue fuera de alcance.
