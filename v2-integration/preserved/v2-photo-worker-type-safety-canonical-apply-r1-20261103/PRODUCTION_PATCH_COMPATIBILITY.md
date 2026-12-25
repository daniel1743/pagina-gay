# PRODUCTION PATCH COMPATIBILITY

```
gate:        V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
patch P1D:   PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff
sha256 P1D:  212de2d61e95f4d0213c9bb81fac34143a9f9adeaf10beab989a69f9f30d2678
```

## 1. Chequeo contra el canonical ya corregido

```
git apply --check --directory=v2-integration/approved \
  preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff
→ EXIT 0
```

```
PRODUCTION_PATCH_COMPATIBLE = YES
PRODUCTION_PATCH_APPLIED    = NO
```

## 2. Por qué no hay conflicto

| Artefacto | Archivos |
|---|---|
| P1D | `tools/photo-worker/worker.ts` |
| candidato de tipos (aplicado) | `src/server/photo/derivative/engine.ts`, `processor.ts` |

Disjuntos. El candidato no toca `worker.ts`
(`94b62c64…74992`, sin cambios), y P1D no toca `src/`.

## 3. Estado de P1D

P1D sigue sin aplicarse, tal como exige este gate. Su contenido y sus cinco
post-chequeos de `apply-patch.sh` no se ven afectados:

| Post-chequeo P1D | Afectado por el candidato |
|---|---|
| guard `payload.ref !== resolution.projectRef` | NO |
| ausencia de `payload.ref !== QA_ALLOWED_REF` | NO |
| import de `QA_ALLOWED_REF` eliminado | NO |
| `worker.ready` con `target` | NO |
| `process.env['QA_ALLOWED_REF']` conservado | NO |

## 4. Secuencia de promoción

Sin cambios respecto al paquete P1: P1A → P1B → P1C → P1D (patch) → P1E (host) →
P1F (arranque) → P1G (E2E). El canonical corregido es el árbol sobre el que se
aplicará P1D cuando el dueño abra la ventana.
