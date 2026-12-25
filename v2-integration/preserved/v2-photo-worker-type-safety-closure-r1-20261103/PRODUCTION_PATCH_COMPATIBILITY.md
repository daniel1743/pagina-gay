# PRODUCTION PATCH COMPATIBILITY

```
gate:        V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1
patch P1D:   PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff
sha256 P1D:  212de2d61e95f4d0213c9bb81fac34143a9f9adeaf10beab989a69f9f30d2678
```

## 1. Compatibilidad

| Chequeo | Resultado |
|---|---|
| `git apply --check` del patch P1D sobre `v2-integration/approved` | **PASS** |
| Aplicación real sobre la copia temporal | **PASS** |
| `tsc` del worker con P1D únicamente | 2 errores (los preexistentes) |
| `tsc` del worker con P1D **+ candidato** | **0 errores** |

El patch P1D y el candidato tocan archivos disjuntos:

| Artefacto | Archivos |
|---|---|
| P1D | `tools/photo-worker/worker.ts` |
| candidato de tipos | `src/server/photo/derivative/engine.ts`, `processor.ts` |

No hay solapamiento ni conflicto de contexto. El orden de aplicación es
indiferente a nivel de diff.

## 2. Qué conserva P1D

Aplicado en la copia temporal con el candidato ya presente:

| Post-chequeo de `apply-patch.sh` | Estado |
|---|---|
| `payload.ref !== QA_ALLOWED_REF` ausente | PASS |
| `payload.ref !== resolution.projectRef` presente | PASS |
| import de `QA_ALLOWED_REF` eliminado | PASS |
| `worker.ready` incluye `target` | PASS |
| `process.env['QA_ALLOWED_REF']` (resolvedor) conservado | PASS |

El candidato no modifica ninguna de estas líneas: `worker.ts` no aparece en su
diff.

## 3. Efecto sobre la promoción P1

La secuencia P1A–P1G del paquete anterior no cambia. Se añade un requisito de
higiene:

- **P1D** sigue aplicando el patch de runtime (ref de Production + `worker.ready`
  con `target`).
- Antes de construir el release del worker, aplicar también
  `PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff` si el dueño lo aprueba, para que el
  typecheck del worker sea 0. No es requisito funcional: Bun elimina los tipos y
  los dos errores no bloquean el arranque.
- Ninguno de los dos diffs toca la base de datos, Storage ni la configuración
  del host.

## 4. Por qué el error no bloquea P1D

`tsc` no forma parte del arranque (`bun worker.ts`). Los dos errores son de
tipos y existían antes de P1D. Aun así, se cierran aquí porque `WORKER_TYPECHECK_CLEAN`
era `NO` y un release que no compila limpio es deuda que se arrastra a
Production.

## 5. Estado

```
WORKER_PATCH_STILL_APPLIES       = YES
WORKER_PATCH_CONTENT_CHANGED     = NO
CANDIDATE_CONFLICTS_WITH_P1D     = NO
CANDIDATE_APPLIED_TO_APPROVED    = NO
COMBINED_TYPECHECK_ERRORS        = 0
```

## 6. Reversión

El candidato es un diff de tipos sobre dos archivos de `src/`. Revertirlo no
afecta a datos, Storage ni al patch P1D. Si se aplicó junto con P1D, revertir el
candidato deja el worker funcionando exactamente igual (vuelven los 2 errores
de tipos, no un fallo de runtime).
