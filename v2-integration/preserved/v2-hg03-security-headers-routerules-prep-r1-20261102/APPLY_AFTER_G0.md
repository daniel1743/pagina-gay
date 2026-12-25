# APPLY_AFTER_G0

Los pasos futuros, en orden. **Ninguno se ejecutó.** Cada uno tiene criterio de PASS y de STOP.

> Requisito de entrada: `G0_FREEZE` declarado por MORADO y `G1` sin cambios pendientes.
> Si algo de esto no se cumple, **no se empieza**.

---

## §1 · Verificar el árbol congelado

```powershell
Set-Location 'v2-integration/approved'

# 1.1 · el archivo no existe todavía
Test-Path 'nitro.config.ts'          # False

# 1.2 · huella del árbol que se va a tocar
Get-FileHash 'vite.config.ts' -Algorithm SHA256
Get-ChildItem 'src' -Recurse -File | Get-FileHash -Algorithm SHA256 |
  Sort-Object Path | Out-File '..\..\..\_hg03_tree_before.txt'

# 1.3 · nada de G1 cambió
Test-Path '.vercel'                  # False
Test-Path 'vercel.json'              # False
```

**PASS:** 1.1–1.3 como se indica. **STOP:** cualquier desvío → el freeze se rompió, se para y se
informa antes de tocar nada.

## §2 · Aplicar el candidato

Opción A — con el diff (recomendada, deja rastro):

```powershell
Set-Location 'v2-integration/approved'
git apply --check '..\preserved\v2-hg03-security-headers-routerules-prep-r1-20261102\NITRO_CONFIG_CANDIDATE.diff'
git -c core.autocrlf=false apply '..\preserved\v2-hg03-security-headers-routerules-prep-r1-20261102\NITRO_CONFIG_CANDIDATE.diff'
```

> `-c core.autocrlf=false` no es decorativo: con `core.autocrlf=true` (el valor de esta máquina) git
> aplica el parche y **convierte a CRLF** al escribir el árbol de trabajo, así que el archivo resultante
> no coincide byte a byte con el candidato. Verificado: con `autocrlf=false` el SHA-256 del archivo
> aplicado es idéntico al del candidato; con `true`, no. El repo usa LF.

Opción B — copiar el archivo:

```powershell
Copy-Item '..\preserved\v2-hg03-security-headers-routerules-prep-r1-20261102\NITRO_CONFIG_CANDIDATE.ts' 'nitro.config.ts'
```

Comprobar inmediatamente que el archivo **no** trae preset:

```powershell
Select-String -Path 'nitro.config.ts' -Pattern '^\s*(preset|defaultPreset|cloudflare|output)\s*:'   # 0 resultados en código
```

**PASS:** el archivo existe y no declara destino de build. **STOP:** si alguien añadió `preset` — es
la segunda vez que se mezclan HG-03 y G1 y hay que separarlo.

## §3 · Typecheck y build

```powershell
Set-Location 'v2-integration/approved'

bun run typecheck           # tsgo --noEmit
```

**PASS:** typecheck limpio. Si `tsgo` no incluye `nitro.config.ts` en su `include`, el archivo queda
sin cubrir: **no** es un fallo del candidato, se anota y se sigue (el build lo evalúa igual).

```powershell
# build con el preset de G1 y el entorno de preview (ver PREVIEW_ENV_MATRIX de G1)
$env:NITRO_PRESET          = 'vercel'
$env:RUNTIME_TARGET        = 'qa'
$env:VITE_RUNTIME_TARGET   = 'qa'
$env:VITE_PUBLIC_INDEXABLE = 'false'

bun scripts/prepare-public-sitemap.mjs
bunx vite build --mode qa
```

## §4 · Verificar el artefacto (antes de desplegar)

```powershell
$cfg = Get-Content '.vercel/output/config.json' -Raw | ConvertFrom-Json
$cfg.version                                                    # 3
$cfg.routes | Where-Object { $_.headers } | ForEach-Object { $_.src }
# esperado: /robots.txt, /sitemap.xml, /anonymous-chat/, /anonymous-chat,
#           /assets/(.*), /static/(.*), /api/(.*), /(.*)
```

Comprobación negativa (D-01 intacto):

```powershell
# las claves de /(.*) y las de /assets/(.*) deben ser disjuntas
($cfg.routes | Where-Object { $_.src -eq '/(.*)' }).headers.PSObject.Properties.Name
# esperado exactamente: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy
```

**PASS:** 8 rutas con `headers` y `/(.*)` con exactamente 4 claves.
**STOP:** si `config.json` no existe → el preset no es `vercel` (G1 CANDIDATE 1 sin aplicar).

## §5 · Preview

Sólo si §4 pasó. `PREVIEW_DEPLOY_COMMANDS.md` §A de G1, sin `--prod`.

## §6 · Ejecutar P-3

```powershell
node '..\preserved\v2-hg03-security-headers-routerules-prep-r1-20261102\P3_HEADER_VERIFIER.mjs' `
     --base 'https://chactivo-v2-<hash>-<team>.vercel.app' `
     --json '..\preserved\<paquete-evidencia>\p3.json'
```

Antes de tener preview, el instrumento se puede (y se debe) validar sin red:

```powershell
node P3_HEADER_VERIFIER.mjs --selftest     # SELFTEST = PASS
```

**PASS:** `P3 = PASS (fail=0)`. **STOP:** cualquier `fail>0` → §7.

## §7 · Rollback inmediato si rompe funcionalidad

Se dispara si C-01, C-05 o cualquier superficie deja de responder 200:

```powershell
Set-Location 'v2-integration/approved'
Remove-Item 'nitro.config.ts'
# reconstruir y volver a desplegar preview (o retirar el deployment, ROLLBACK.md)
```

Detalle completo en `ROLLBACK.md`. El rollback **no** toca el preset ni Vercel: es borrar un archivo.

---

## §8 · Checklist de la ventana de release

- [ ] G0 declarado y árbol congelado verificado (§1).
- [ ] Candidato aplicado **sin** `preset` (§2).
- [ ] Typecheck ejecutado; resultado anotado (§3).
- [ ] Build con `NITRO_PRESET=vercel` y `--mode qa` (§3).
- [ ] `config.json` con 8 rutas de cabeceras y 4 claves en `/(.*)` (§4).
- [ ] Preview desplegado sin `--prod` (§5).
- [ ] `P3 = PASS` con JSON de evidencia guardado (§6).
- [ ] Verificador de G1 (V-01…V-25) sigue en PASS: las cabeceras no rompieron nada.
- [ ] Evidencia archivada con `SHA256SUMS.txt`.

```
APPLY_AFTER_G0_READY = YES   (no ejecutado)
```

## §9 · Si algo del checklist falla, qué NO hacer

| tentación | por qué no |
|---|---|
| activar CSP «para completar» | `BLOCKED` por CSP-01; rompe la hidratación sin nonce |
| mover cabeceras a `vite.config.ts` | el tipo `nitro` del plugin no admite `routeRules` (`dist/index.d.ts:66-77`) |
| añadir `vercel.json` al proyecto | dos fuentes de verdad para lo mismo; ver `VERCEL_CONFIG_CANDIDATE.md` de G1, CANDIDATE 5 |
| tocar `/raíz/vercel.json` | es de V1 y de Producción |
| desplegar «para ver si las cabeceras salen» | el artefacto se inspecciona antes (§4); desplegar a ciegas es cómo se descubre un 404 global en producción |
