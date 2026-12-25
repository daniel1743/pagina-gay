# PREVIEW_DEPLOY_COMMANDS

> # ⚠ NINGÚN COMANDO DE ESTE DOCUMENTO SE HA EJECUTADO
> Son los comandos **futuros**, posteriores a `G0` + freeze. Este paquete es preparación.

> # 🟩 SECCIÓN A = PREVIEW        (permitida tras G0 y freeze)
> # 🟥 SECCIÓN B = PRODUCTION     (PROHIBIDA en este gate, sin excepción)

Las dos secciones están separadas por bandas de color y **nunca comparten bloque de comandos**.
La sección B existe sólo para que, cuando llegue su momento, nadie improvise. Si alguien ejecuta la
sección B hoy, ha fallado el gate.

---

## §0 · Estado del entorno de ejecución (medido hoy)

| herramienta | estado |
|---|---|
| `vercel` CLI | **58.3.0**, en PATH (`C:\Users\Lenovo\AppData\Roaming\npm\vercel.ps1`) |
| `node` | v24.21.0 |
| `bun` | **NO está en PATH** → B-04. Afecta a `vercel build` local. Ver §A-3 |
| Proyecto Vercel V2 | **no existe**, `approved/.vercel/` no existe → B-05 |
| `approved` en Git | **0 archivos** → B-01 decide la ruta |

## §1 · B-01 obliga a elegir ruta antes de escribir un solo comando

| ruta | qué es | requisito | estado |
|---|---|---|---|
| **A** | deploy desde local (CLI sube o preconstruye) | nada de Git; sí credenciales Vercel + `vercel link` | **viable hoy** → es la ruta del runbook |
| **B** | proyecto con integración Git y Root Directory `v2-integration/approved` | versionar `approved` (**push**) | **bloqueada**: exige push, prohibido en este gate |

Todo lo que sigue asume **ruta A**. La ruta B no se escribe en comandos hasta que exista una
decisión explícita del owner sobre versionar `v2-integration/approved`.

---

# 🟩 SECCIÓN A — PREVIEW

Requisitos previos, en este orden:

1. `G0` cerrado y freeze de producto declarado.
2. B-04 resuelto (bun 1.3.3 en PATH) **si** se va a usar `vercel build` local (§A-2/A-3).
3. CANDIDATE 3 aplicado (`.vercel` en `.gitignore` de `approved`) **antes** del link.
4. CANDIDATE 1 aplicado (variable `NITRO_PRESET=vercel` en Preview).

## §A-1 · Enlazar el proyecto (una sola vez, y con nombre nuevo)

```powershell
Set-Location 'v2-integration/approved'

# Crea un proyecto NUEVO en Vercel. NO reutilizar 'pagina-gay.' (es V1).
vercel link
#   → "Set up and develop ... ?"            → Y
#   → "Which scope?"                        → el team correcto
#   → "Link to existing project?"           → N   (NO enlazar al de V1)
#   → "What's your project's name?"         → chactivo-v2   (nombre nuevo, no 'pagina-gay')
#   → "In which directory is your code?"    → ./            (ya estamos en approved)
```

Verificación inmediata (la que impide re-enlazar V1 por error):

```powershell
Get-Content '.vercel/project.json' | ConvertFrom-Json | Select-Object projectName, projectId
# criterio: projectName = 'chactivo-v2'
# PROHIBIDO que aparezca 'pagina-gay.' o prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk
```

## §A-2 · Traer el entorno de Preview y construir en local

```powershell
Set-Location 'v2-integration/approved'

vercel pull --yes --environment=preview      # deja .vercel/.env.preview.local y .vercel/project.json
vercel build                                  # usa las variables de Preview, sin secretos en la shell
```

`vercel build` ejecuta el **build command del proyecto**. Para V2 debe ser exactamente:

```
bun scripts/prepare-public-sitemap.mjs && vite build --mode qa
```

> No `bun run build`: ese es el script de producción y con `RUNTIME_TARGET=qa` falla a propósito.
> Si `vite` no se resuelve desde `node_modules/.bin` en la imagen de build, el comando equivalente es
> `bun scripts/prepare-public-sitemap.mjs && bunx vite build --mode qa`.

Verificación antes de desplegar (obligatoria, ver `V1_V2_MISDEPLOY_GUARDS.md` §3):

```powershell
Test-Path '.vercel/output/config.json'                            # True
(Get-Content '.vercel/output/config.json' -Raw | ConvertFrom-Json).version   # 3
Get-ChildItem '.vercel/output' -Recurse -Filter 'wrangler.json'    # vacío
```

## §A-3 · Desplegar el preview

```powershell
Set-Location 'v2-integration/approved'

# PREVIEW: sin --prod. El flag --prod NO debe aparecer en esta línea, jamás.
vercel deploy --prebuilt
```

La CLI imprime una URL del tipo `https://chactivo-v2-<hash>-<team>.vercel.app`. **Ésa** es la URL
del preview. No se le asigna ningún dominio.

**Variante A-3bis — build remoto (si bun no está en local, B-04 abierto):**

```powershell
Set-Location 'v2-integration/approved'

# El CLI sube el árbol y Vercel construye. Requiere CANDIDATE 4 (.vercelignore).
vercel deploy
```

Con la variante remota el artefacto **no** se puede inspeccionar antes de publicar; por eso se
prefiere A-2/A-3. Si se usa la remota, todas las guardas de artefacto de
`V1_V2_MISDEPLOY_GUARDS.md` §3 se ejecutan **después**, como verificación de deployment, y un fallo
obliga a retirar el preview inmediatamente (`PREVIEW_ROLLBACK.md`).

## §A-4 · Registro del deployment (evidencia)

```powershell
vercel ls                                      # deployments del proyecto, con URL y estado
vercel inspect <deployment-url>                # target, creation date, build, funciones
vercel inspect <deployment-url> --logs         # sólo si hace falta diagnosticar
```

Anotar en la evidencia: `deployment id`, `url`, `target = preview`, `created_at`, `git_metadata:
absent` (deploy por CLI, no por Git).

---

# 🟥 SECCIÓN B — PRODUCTION

> # ⛔ NO EJECUTAR. NO EN ESTE GATE. NO SIN UN GATE DE PRODUCCIÓN APROBADO.
> Producción tiene hoy **V1** y el dominio `chactivo.com`. Nada de esta sección está autorizado.

Se documenta aquí **por una sola razón**: que el día que se autorice, el comando no se improvise y
nadie confunda preview con producción. Diferencias que hacen imposible la confusión:

| | PREVIEW (sección A) | PRODUCTION (sección B) |
|---|---|---|
| flag | `--prebuilt` o ninguno | **`--prod`** |
| entorno de variables | `Preview` | `Production` |
| `VITE_PUBLIC_INDEXABLE` | `false` | `true` (B-06) |
| `RUNTIME_TARGET` | `qa` | ausente o `production` |
| dominio afectado | ninguno | **`chactivo.com`** |
| reversible sin coste | sí, borrando el deployment | **no**: hay tráfico real |
| gate previo | `G0` + freeze | un gate de producción **escrito**, hoy inexistente |

Boceto **NO ejecutable** (para cuando exista el gate de producción):

```powershell
# ⛔ PRODUCTION — requiere gate propio, freeze de producto y aprobación del owner
# Set-Location 'v2-integration/approved'
# vercel pull --yes --environment=production
# vercel build --prod
# vercel deploy --prebuilt --prod        # ← ÚNICA línea del repo que lleva --prod
```

Reglas duras de la sección B:

1. **`--prod` sólo puede aparecer en la sección B.** Si aparece en un historial de shell junto a
   `RUNTIME_TARGET=qa`, hay que investigar un incidente, no un despliegue.
2. El build de producción **exige** `VITE_PUBLIC_INDEXABLE=true`; sin él el sitio queda `noindex`
   y `scripts/verify-release-indexability.mjs` falla a propósito (`verify:release`).
3. Producción **no** se toca desde este paquete ni con `vercel rollback`, ni con alias, ni con
   variables. Ver `PREVIEW_ROLLBACK.md` §4.

---

## §C · Tabla resumen de comandos futuros (ruta A)

> En los bloques de comandos, todo lo que va entre `<` `>` es un **marcador de posición** que hay que
> sustituir (`<deployment-url>`, `<deployment-id>`). No son líneas ejecutables tal cual.

| # | propósito | comando | ¿ejecutado? |
|---|---|---|---|
| 1 | enlazar proyecto nuevo | `vercel link` (en `approved`) | **NO** |
| 2 | credenciales + entorno | `vercel pull --yes --environment=preview` | **NO** |
| 3 | build de preview | `vercel build` | **NO** |
| 4 | guardas de artefacto | ver `V1_V2_MISDEPLOY_GUARDS.md` §3 | **NO** |
| 5 | deploy de preview | `vercel deploy --prebuilt` | **NO** |
| 6 | verificación | ver `PREVIEW_VERIFIER.md` | **NO** |
| 7 | producción | **sección B** | **NO — prohibido** |

```
DEPLOY_EXECUTED = NO
```

## §D · Checklist de seguridad previo a pulsar Enter (imprimir y marcar)

- [ ] `G0` cerrado y freeze declarado por MORADO.
- [ ] `git status` limpio de archivos de producto; `.output`/`.vercel` no versionados.
- [ ] `.vercel/project.json` **no** es el de V1 (`pagina-gay.` / `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`).
- [ ] Variables de Preview creadas y **sólo** las nueve de `PREVIEW_ENV_MATRIX.md` §3.
- [ ] `NITRO_PRESET=vercel` presente en Preview.
- [ ] `.vercel/output/config.json` con `version: 3`.
- [ ] Cero `wrangler.json` dentro de `.vercel/output`.
- [ ] Marcador `api/health` presente en `.vercel/output/functions/__server.func/**/*.mjs`.
- [ ] La línea a ejecutar **no** contiene `--prod`.
- [ ] Hay a mano el procedimiento de `PREVIEW_ROLLBACK.md`.

