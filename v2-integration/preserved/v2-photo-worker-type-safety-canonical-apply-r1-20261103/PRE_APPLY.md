# PRE-APPLY

```
gate:       V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
candidato:  PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff
árbol:      v2-integration/approved
```

## 1. Integridad del candidato

| Chequeo | Esperado | Obtenido |
|---|---|---|
| SHA-256 del diff | `14664c0f6b7047bba6f97823480c418db57ae44f19185dffe79e1267d2723348` | **MATCH** |
| `SHA256SUMS.txt` del paquete anterior | 9/9 OK | **9/9 OK** |

```
CANDIDATE_SHA_MATCH = YES
```

## 2. Baseline del canonical

Antes de aplicar:

| Archivo | SHA-256 | Esperado |
|---|---|---|
| `src/server/photo/derivative/engine.ts` | `381af4824ded7125c9c60cf77c3886f49f49fd583bd62ecaac0a205b9704db14` | MATCH |
| `src/server/photo/derivative/processor.ts` | `ea9a27c5f193a1d80db26e7f7e37de1ca818843a35f77df130043409f95f66a7` | MATCH |
| `tools/photo-worker/worker.ts` | `94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992` | MATCH (no se toca) |

## 3. Aplicabilidad

```
git apply --check --directory=v2-integration/approved \
  preserved/v2-photo-worker-type-safety-closure-r1-20261103/PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff
→ EXIT 0
```

```
git apply --stat
 src/server/photo/derivative/engine.ts    |   12 +++++++++++-
 src/server/photo/derivative/processor.ts |   22 +++++++++++++++++++++-
 2 files changed, 32 insertions(+), 2 deletions(-)
```

```
APPLY_CHECK = PASS
```

## 4. Incidente de aplicación (documentado)

`git apply` respeta `core.autocrlf`. En este repositorio está en `true`, y el
árbol canónico usa **LF**. La primera aplicación convirtió los dos archivos a
CRLF (165 y 465 líneas con `\r\n`), alterando los bytes sin alterar la semántica.

Secuencia exacta:

1. Aplicación con la configuración por defecto → archivos en CRLF.
2. Detección por recuento de bytes (`CRLF > 0`), no por el resultado del comando.
3. Reversión del contenido (`git apply --reverse`), que también dejó CRLF.
4. Restauración mecánica de fin de línea a LF (sólo `\r\n` → `\n`).
5. Verificación: los SHA-256 vuelven a ser exactamente los del baseline
   (`381af48…`, `ea9a27c5…`).
6. Reaplicación con `git -c core.autocrlf=false apply`.
7. Verificación: los SHA-256 finales son los del candidato validado
   (`aebab990…`, `92cd4ef5…`), con `CRLF = 0`.

No hubo edición manual de contenido: el único paso fuera de `git apply` fue la
restauración mecánica de fin de línea para volver al baseline, verificada por
hash. El estado final está demostrado en `APPLIED_DIFF.md`.

```
APPLY_METHOD_FINAL = git -c core.autocrlf=false apply
LINE_ENDINGS_CANONICAL = LF (preserved)
```
