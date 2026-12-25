# PRE_FREEZE_TEST_MATRIX

Comandos exactos para ejecutar **después** del cierre de escritores. Hoy **no se ha ejecutado
ninguno**: mientras haya escritores activos, correr la suite mide un árbol que ya no existe.

```
TESTS_EXECUTED = NO
REASON         = ACTIVE_PRODUCT_WRITERS != 0
```

---

## §0 · Prerrequisito técnico: `bun`

Todo el pipeline del árbol canónico invoca `bun` (`package.json:4` `packageManager: bun@1.3.3`,
`scripts.build = bun scripts/…`). En esta máquina:

```
bun --version   → no reconocido (B-04, heredado de G1)
node --version  → v24.21.0
```

Mientras B-04 siga abierto, `bun run typecheck` y `bun run test` **no arrancan**. Alternativas
medidas: `bun` instalado (preferido) o los binarios de `node_modules/.bin` directamente.

## §1 · Matriz

| # | paso | comando | criterio de PASS | coste |
|---|---|---|---|---|
| T-1 | typecheck | `bun run typecheck` (`tsgo --noEmit`) | exit 0, 0 errores | ~1 min |
| T-2 | tests críticos | ver §2 | todos verdes | ~2 min |
| T-3 | suite completa | `bun run test` (`vitest run`) | exit 0, 0 fallos | ~5-10 min |
| T-4 | lint | `bun run lint` (`eslint .`) | exit 0 | ~1 min |
| T-5 | hash del árbol | `GENERATE_G0_TREE_MANIFEST --freeze` | `tree_hash` emitido | ~2 min |
| T-6 | integridad G1 | verificar `SHA256SUMS.txt` del paquete G1 | `HASHES_OK` | segundos |
| T-7 | integridad HG-03 | verificar `SHA256SUMS.txt` del paquete HG-03 | `HASHES_OK` | segundos |
| T-8 | release verification | `bun run verify:release` | **no aplica al freeze** — ver §3 | — |

Orden recomendado: **T-6, T-7 → T-1 → T-2 → T-3 → T-4 → T-5**. Los dos primeros son gratis y
confirman que los paquetes de gate siguen intactos antes de invertir 15 minutos en la suite.

## §2 · T-2 · Tests críticos (los que cubren lo que el release toca)

```powershell
cd 'v2-integration/approved'

bunx vitest run `
  src/test/runtime-environment.test.ts `
  src/test/auth-session-adapter.test.ts `
  src/test/auth-rules-eligibility.test.ts `
  src/test/profile-people-safety.test.ts `
  src/test/photo-endpoint.test.ts `
  src/test/photo-mutation-ports.test.ts `
  src/test/client-server-boundary.test.ts `
  src/test/design2-contract.test.ts `
  src/test/contracts.test.ts `
  src/test/revision4.test.tsx `
  src/test/revision5-gates.test.tsx `
  src/test/rooms-ports.test.ts `
  src/test/settings-legal-reconciliation.test.tsx `
  src/test/a11y-primitives.test.tsx
```

Por qué estos catorce: son los que sostienen las invariantes que este release no puede romper —
entorno QA/Producción, frontera cliente/servidor (ningún secreto en el bundle), contrato de foto,
privacidad de perfil/personas, contratos de `design.2`, y las dos superficies que más se movieron
en la última ventana (rooms/Principal, ajustes/legal).

Si alguno de estos falla, el freeze **no se firma**: es una regresión de producto, no un problema de
proceso.

## §3 · T-8 · `verify:release` — no es un check de freeze

`scripts/verify-release-indexability.mjs` valida el **artefacto de producción**: exige
`VITE_PUBLIC_INDEXABLE=true`, lee `.output/` y comprueba `index, follow` en las superficies públicas.

En un freeze eso no aplica:

- el árbol no se construye durante `G0`;
- el preview usa `VITE_PUBLIC_INDEXABLE=false` (fail-closed);
- `.output/` es un artefacto regenerable y el manifiesto lo excluye.

Se ejecuta **en el build de producción**, después de `G0`, no antes. Registrarlo aquí evita que
alguien lo dispare en el freeze, vea «RELEASE BLOCKED» y crea que el árbol está roto.

## §4 · T-6 / T-7 · Integridad de los paquetes de gate

```powershell
foreach ($pkg in @(
  'v2-integration/preserved/v2-g1-vercel-preview-preparation-r1-20261102',
  'v2-integration/preserved/v2-hg03-security-headers-routerules-prep-r1-20261102'
)) {
  Push-Location $pkg
  $ok = $true
  Get-Content 'SHA256SUMS.txt' | ForEach-Object {
    $h, $n = $_ -split '  '
    if ((Get-FileHash $n -Algorithm SHA256).Hash.ToLower() -ne $h) { $ok = $false; Write-Host "MISMATCH $n" }
  }
  Pop-Location
  Write-Host ("{0} → {1}" -f $pkg, $(if ($ok) { 'HASHES_OK' } else { 'BROKEN' }))
}
```

## §5 · Qué hacer con los resultados

| resultado | acción |
|---|---|
| todo verde | se puede hashear y firmar el freeze |
| T-1 rojo | no es congelable: hay un error de tipos en producto → al owner del área |
| T-2/T-3 rojo | no es congelable: regresión → al owner, con el test y el archivo |
| T-4 rojo con sólo estilo | **no** bloquea el freeze por sí solo; se registra como deuda |
| T-5 rojo (hash inestable) | alguien escribió durante el hash → repetir con los escritores cerrados |
| T-6/T-7 roto | un paquete de gate fue modificado: **parar todo** y averiguar quién |

## §6 · Registro de la ejecución (plantilla)

```
RUN_AT_UTC      =
TREE_HASH_BEFORE=
T-1 typecheck   = PASS/FAIL  (n errores)
T-2 critical    = PASS/FAIL  (n tests, n fallos)
T-3 full suite  = PASS/FAIL  (n tests, n fallos)
T-4 lint        = PASS/FAIL
T-5 tree_hash   =
T-6 G1          = HASHES_OK / BROKEN
T-7 HG-03       = HASHES_OK / BROKEN
EXECUTED_BY     =
```

La firma del freeze debe acompañar este bloque. Sin números, «los tests pasan» no es evidencia.
