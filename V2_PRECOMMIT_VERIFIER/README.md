# V2 · Verificador independiente de precommit

`verify-precommit.mjs` + `expected.json`

Gate que lo introduce: **`V2_CANONICAL_FRONTEND_GIT_PRECOMMIT_INDEPENDENT_VERIFIER_R1`**
Plan que congela las cifras: **`V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1`**

## Qué garantiza

Falla cerrado (exit 1) si el conjunto a versionar contiene alguna ruta de `preserved/`,
`reference/`, `incoming/`, cualquier `.env`, cualquier directorio generado, cualquier captura
PNG fuera de `public/`, logs de servidor de desarrollo, o cualquier ruta fuera de
`v2-integration/`. Falla también si falta un archivo necesario para reconstruir V2, si el
conjunto no coincide con las cifras congeladas, o si hay material secreto (JWT con claims de
identidad, claves con forma de literal, claves privadas, tokens OAuth).

## Qué NO hace

No ejecuta `git add`, no escribe el índice, no modifica `.gitignore`, no mueve ni borra nada,
no lanza builds ni tests, y **no imprime nunca el contenido de un secreto** — sólo ruta y clase.

## Uso

```bash
# 1. Antes de aplicar el delta de .gitignore: simula las reglas sobre el árbol real.
node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --predict

# 2. Ver el delta real del árbol contra lo congelado.
node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --predict --refreeze

# 3. Tras aplicar el delta: mismo predicado que usa `git add`.
node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --phase=pre

# 4. Tras el commit: verifica el árbol commiteado, no el working tree.
node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --phase=post --rev=HEAD

# 5. Alternativa: evalúa una salida de `git add --dry-run` ya guardada.
node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --from-dry-run=dryrun.txt

# 6. Prueba del propio verificador (23 casos, sin tocar git ni el disco del repo).
node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --selftest
```

Flags: `--json` · `--refreeze` · `--selftest`

Códigos de salida: `0` PASS · `1` FAIL · `2` error de entorno.

## Checks

| id | Qué comprueba |
|---|---|
| `C1_COUNT_EXACT` | total 360 · approved 352 · sueltos 8 · reparto por dirección, tolerancia **CERO** |
| `C2_FORBIDDEN_PATHS` | rutas que nunca pueden entrar (fail closed) |
| `C3_CANONICAL_COMPLETENESS` | 40 rutas imprescindibles presentes |
| `C3b_LOOSE_PROJECT_COHERENCE` | el `package.json` suelto viene con su `tsconfig`, `src/` y `tests/` |
| `C4_SECRET_SCAN` | material secreto en el contenido de los 363 archivos |
| `C5_PRESERVED_JWT_GUARD` | los 9 ficheros con JWT existen, no están en el conjunto y no son añadibles |
| `C6_DEPLOY_DRIFT` | `CANONICAL_SOURCE_PATH` vs `BUILD_SOURCE_PATH` vs `DEPLOY_SOURCE_PATH` |
| `C7_CONTRACT_DRIFT` | los 5 hashes de `delivery/CONTRACTS.sha256` y sus espejos |

`C6` y `C7` **informan**, no bloquean: describen deuda conocida. `C1`, `C2`, `C3`, `C3b` y `C4`
bloquean. `C5` devuelve `GAP` mientras `preserved/` no esté ignorado.

## Regla de oro

Las cifras de `expected.json` **no se recalculan solas**. Si el árbol cambia, el verificador
falla y hay que volver a medir con `--refreeze` y aprobar un re-freeze explícito. Un verificador
que se autoajusta no verifica nada.
