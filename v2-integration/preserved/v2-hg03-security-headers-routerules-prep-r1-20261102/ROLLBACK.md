# ROLLBACK

HG-03 introduce **un solo archivo nuevo** y **cero cambios** en producto, preset o Vercel. Eso hace
que el rollback sea el más barato posible: borrar un archivo.

---

## §1 · Clasificación del fallo (decide la acción)

| clase | síntoma | acción | coste |
|---|---|---|---|
| **R-1 · Cadena de rutas cortada** (U-01) | `/` no da 200; `/api/health` no da 200 | borrar `nitro.config.ts` y reconstruir | minutos |
| **R-2 · Cabecera con valor equivocado** | P-3 falla una cabecera pero el sitio funciona | **no** es rollback: es corrección del valor en el candidato | minutos |
| **R-3 · Ruptura funcional** (Auth, foto, Principal) | flujo deja de funcionar tras el deploy | borrar y reconstruir; retirar preview si hace falta | minutos |
| **R-4 · Cabecera ausente** | P-3 marca AUSENTE | probablemente el preset no es `vercel`: no es rollback, es build | minutos |
| **R-5 · Doble cabecera contradictoria** | P-3 `dup.*` con valores distintos | alguien reintrodujo la colisión de D-01: volver al candidato | minutos |

## §2 · Rollback inmediato (el que se usa sin pensar)

```powershell
Set-Location 'v2-integration/approved'

# 1 · evidencia ANTES de tocar nada
node '..\preserved\v2-hg03-security-headers-routerules-prep-r1-20261102\P3_HEADER_VERIFIER.mjs' `
     --base 'https://<preview>' --json '..\preserved\<evidencia>\p3-fail.json'

# 2 · deshacer: un solo borrado
Remove-Item 'nitro.config.ts'

# 3 · reconstruir (mismo preset de G1; sin el archivo, sin cabeceras)
bun scripts/prepare-public-sitemap.mjs
bunx vite build --mode qa

# 4 · comprobar que el artefacto ya no lleva las reglas
$cfg = Get-Content '.vercel/output/config.json' -Raw | ConvertFrom-Json
$cfg.routes | Where-Object { $_.headers } | Measure-Object | Select-Object -ExpandProperty Count
# esperado: sólo las que genera el plugin de vite para /assets/** (o 1)
```

`vercel deploy --prebuilt` (sin `--prod`) para reponer el preview. Si el preview defectuoso hay que
retirarlo además, `PREVIEW_ROLLBACK.md` §2 de G1.

## §3 · Rollback quirúrgico (cuando sólo sobra un grupo)

Si P-3 demuestra que un único grupo rompe algo y el resto está bien, se puede desactivar **ese**
grupo comentando sus 2-3 líneas y reconstruyendo. Regla: se documenta **cuál** y **por qué** en el
paquete de evidencia; un grupo desactivado sin registro es indistinguible de un olvido.

Orden recomendado de sacrificio si hay que elegir (de menos a más coste):

1. `G2`/`G3` (`/anonymous-chat`) — formales, no cambian comportamiento.
2. `G4` (`/static/**`) — no existe en V2.
3. `G1b` (`/api/**` CORS) — mismo origen, no interviene.
4. `G6`/`G7` (`sitemap`/`robots`) — sólo cabeceras de caché y charset.
5. `G1` (seguridad global) — **nunca** se sacrifica sin decisión explícita: es el objetivo del gate.

## §4 · Lo que el rollback **no** toca

| cosa | por qué |
|---|---|
| `NITRO_PRESET=vercel` (G1) | es otra corrección; el rollback de HG-03 no la revierte. Si se revierte, el sitio deja de desplegarse en Vercel |
| `vite.config.ts` | este gate no lo modificó |
| `public/robots.txt`, `public/sitemap.xml` | los regenera el build; el contenido fail-closed es idéntico |
| `/raíz/vercel.json` (V1) | es Producción |
| variables de Vercel | ninguna se tocó |
| `chactivo.com` | no se menciona en ningún comando ejecutable de este paquete |

## §5 · Evidencia obligatoria

```
v2-integration/preserved/<paquete-evidencia>/
  P3-fail.json            # salida del verificador en el estado defectuoso
  p3-after-rollback.json  # salida tras el rollback (cabeceras ausentes = esperado)
  R-<clase>.md            # una página: qué pasó, qué se midió, qué se decidió
  SHA256SUMS.txt
```

Sin el `P3-fail.json` el rollback no enseña nada y el siguiente intento repite el error.

## §6 · Verificación de que el rollback quedó limpio

```powershell
Test-Path 'nitro.config.ts'                                        # False
Get-FileHash 'vite.config.ts' -Algorithm SHA256                    # igual que en APPLY_AFTER_G0 §1.2
git status --short -- 'v2-integration/approved' | Measure-Object   # 0 archivos de producto
```

```
ROLLBACK_READY       = YES
ROLLBACK_COST        = 1 borrado + 1 build
PRODUCTION_IMPACT    = none
PRESET_REVERTED      = never
```
