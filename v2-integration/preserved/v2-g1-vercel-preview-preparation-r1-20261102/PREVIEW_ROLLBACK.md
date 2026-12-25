# PREVIEW_ROLLBACK

Cómo retirar un preview defectuoso, cómo volver al deployment anterior, cómo **no** tocar Production
y cómo conservar la evidencia.

Comandos del CLI verificado en esta máquina: **Vercel CLI 58.3.0**, con `rm|remove`, `inspect`,
`ls|list`, `logs`, `redeploy`, `promote`, `rollback`, `alias`, `api` disponibles (`vercel --help`).

---

## §0 · Principio

Un deployment de preview **no** es un recurso crítico: es inmutable, no sirve tráfico de usuarios y
no tiene dominio. Retirarlo es barato. Lo que **no** es barato es confundirlo con Producción.

```
PREVIEW_ROLLBACK ≠ PRODUCTION_ROLLBACK
```

Todo lo de este documento ocurre **dentro del proyecto V2 de preview**. `chactivo.com` y el proyecto
`pagina-gay.` no se mencionan en ningún comando ejecutable.

> Convención de lectura: en los bloques de comandos, todo lo que va entre `<` `>` es un **marcador
> de posición** que hay que sustituir (`<deployment-url>`, `<id>`, `<alias>`). No son líneas
> ejecutables tal cual — PowerShell las rechazaría al parsear, que es el comportamiento correcto.

## §1 · Clasificación del defecto (decide la acción)

| clase | síntoma | acción | urgencia |
|---|---|---|---|
| **R-1 · Misdeploy de V1** | `V1_V2_MISDEPLOY_GUARDS.md` §6 fila 3 | **retirar el deployment** (§2) | inmediata |
| **R-2 · Entorno equivocado** | `/api/health` → `runtimeTarget: production` | **retirar** + corregir variables (§4) | inmediata |
| **R-3 · Build desfasado** | `/api/health` 404, SSR sí | **no** retirar; reconstruir | baja |
| **R-4 · Build roto** | `5xx` generalizado, HTML de error de V2 | retirar o reemplazar por el anterior (§3) | media |
| **R-5 · Fuga de secreto** | cualquier indicio | **retirar ya** + incidente de credenciales (fuera de este paquete) | máxima |
| **R-6 · Regresión de producto** | el producto no se comporta | **no** se arregla desde aquí: se documenta y se devuelve al owner | media |

Regla: **R-1, R-2 y R-5 nunca se diagnostican «en caliente» sobre el deployment**. Se retira primero
y se investiga con el artefacto local.

## §2 · Retirar el preview defectuoso

```powershell
Set-Location 'v2-integration/approved'

# 1 · identificar el deployment (id, url, target, created)
vercel ls

# 2 · congelar la evidencia ANTES de borrar
vercel inspect <deployment-url> *> "..\preserved\<paquete-evidencia>\inspect-<id>.txt"

# 3 · retirar
vercel rm <deployment-url>
#    (pide confirmación; en modo no interactivo usar --yes si el CLI lo ofrece en esta versión)
```

Qué hace `vercel rm`: elimina **ese deployment**. No toca el proyecto, no toca variables, no toca
dominios, no toca otros deployments.

Si el preview tenía alias (no es el caso del runbook de G1, que no asigna dominios):

```powershell
vercel alias ls
# si aparece un alias apuntando al deployment defectuoso:
vercel alias rm <alias>
```

> **Nunca** ejecutar `vercel remove <project>` ni `vercel projects rm`: eso borra el **proyecto**, con
> sus variables y su historial. `rm <deployment>` y `remove <project>` no son lo mismo.

## §3 · Volver al deployment anterior

Un deployment de preview es inmutable: «volver» significa **desplegar de nuevo** o **apuntar a uno
existente**. Dos caminos, del más seguro al más cómodo:

### 3.1 Reconstruir desde el artefacto ya verificado (preferido)

```powershell
Set-Location 'v2-integration/approved'
# el árbol está en el mismo estado que produjo el deployment bueno
vercel build
# guardas pre-deploy (V1_V2_MISDEPLOY_GUARDS.md §3)
vercel deploy --prebuilt
```

Ventaja: el artefacto se inspecciona antes de publicar. Es el único camino que permite decir «este
es el bueno» **antes** de que exista URL.

### 3.2 Reutilizar un deployment anterior existente

```powershell
vercel ls                                  # localizar el deployment bueno por fecha
vercel inspect <deployment-bueno>          # confirmar que es el esperado
vercel redeploy <deployment-bueno>         # reconstruye y despliega ese mismo código
```

`vercel redeploy` crea un **deployment nuevo** a partir de uno anterior: es la forma limpia de volver
sin tocar el proyecto. Sirve también cuando el bueno ya fue retirado del listado.

### 3.3 Lo que **no** se usa para volver un preview

| comando | por qué no |
|---|---|
| `vercel promote <id>` | «promote» apunta al **current/production** del proyecto. Convierte un preview en el deployment «actual». En un proyecto sin dominio no cambia `chactivo.com`, pero cambia el significado del proyecto y complica la auditoría. **Prohibido en G1** |
| `vercel rollback <id>` | atajo de rollback **de producción**. Es exactamente el comando que puede tocar el dominio equivocado si alguien está enlazado al proyecto de V1. **Prohibido en este gate, sin excepción** |
| `vercel alias set` | crearía un dominio estable para un artefacto que aún no está certificado |

> Si alguien necesita `promote` o `rollback`, está resolviendo un problema de **Producción**, y eso
> requiere el gate de Producción (`PREVIEW_DEPLOY_COMMANDS.md` §B), no este paquete.

## §4 · Cómo evitar tocar Production (lista de comprobación antes de cualquier comando)

```powershell
# ¿en qué proyecto estoy enlazado?
Get-Content '.vercel/project.json' | ConvertFrom-Json | Select-Object projectName, projectId
# Debe ser el proyecto V2. Si dice 'pagina-gay.' o prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk → PARAR.
```

Y la comprobación que de verdad protege, mirando el comando antes de pulsar Enter:

| señal | preview | producción |
|---|---|---|
| `--prod` presente | ❌ nunca | ✅ sí |
| `--environment=production` en `pull` | ❌ | ✅ |
| `promote` / `rollback` | ❌ | sólo con gate |
| nombre de proyecto | `chactivo-v2` | `pagina-gay.` |
| dominio afectado | `.vercel.app` | `chactivo.com` |

Reglas duras:

1. `chactivo.com` **no** aparece en ningún comando ejecutable de este paquete.
2. El proyecto `pagina-gay.` (`prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`) no se re-enlaza, no se toca, no se
   inspecciona con `inspect` siquiera: es Producción.
3. `vercel rollback` queda prohibido hasta que exista un gate de Producción por escrito.
4. Si se descubre que el preview estaba sirviendo el proyecto de V1, el incidente es de **enlace de
   proyecto**, no de deployment: se documenta y se para.

## §5 · Conservar la evidencia

Sin evidencia, un rollback es una anécdota. Cada retirada deja:

```
v2-integration/preserved/<paquete-de-evidencia>/
  README.md
  inspect-<deployment-id>.txt        # salida de `vercel inspect`
  verifier.json                      # salida de PREVIEW_VERIFIER (antes de retirar)
  guard-httpprobe.txt                # salida de V1_V2_MISDEPLOY_GUARDS §5
  rollback.json                      # ver §5.2
  SHA256SUMS.txt
```

### 5.2 `rollback.json` — plantilla

```json
{
  "gate": "V2_G1_VERCEL_PREVIEW_PREPARATION_R1",
  "event": "preview_removed",
  "reason_class": "R-1 | R-2 | R-3 | R-4 | R-5 | R-6",
  "defect": "descripcion factual, sin adjetivos",
  "deployment": {
    "id": "dpl_...",
    "url": "https://chactivo-v2-...vercel.app",
    "created_at": "...",
    "before_removal": {
      "health": { "status": 404, "service": null, "runtimeTarget": null },
      "manifest_json": 200,
      "ssr_marker": false
    }
  },
  "action": {
    "command": "vercel rm <url>",
    "executed_at": "...",
    "by": "..."
  },
  "production_touched": false,
  "project_relinked": false,
  "evidence_dir": "v2-integration/preserved/<...>/"
}
```

`production_touched: false` y `project_relinked: false` no se escriben por optimismo: se declaran
después de mirar `.vercel/project.json` y de confirmar que ningún comando de la sección B se ejecutó.

### 5.3 Qué se conserva siempre, aunque el defecto sea vergonzoso

- La salida cruda de `inspect` **antes** de borrar (después es irrecuperable).
- El `verifier.json` con los fallos tal cual.
- La captura de `/api/health`.
- Los headers del deployment. Un rollback sin el «antes» no permite aprender nada.

## §6 · Ensayo en seco (recomendado antes del primer deploy real)

Cuando exista el proyecto y **antes** de desplegar el primer artefacto de producto:

1. Desplegar un preview trivial y retirarlo con `vercel rm`. Objetivo: que el operador haya ejecutado
   el comando una vez en un caso sin consecuencias.
2. Guardar `inspect` + `rollback.json` de ese ensayo como evidencia de procedimiento.
3. Sólo entonces, desplegar el artefacto de producto.

Un rollback que se lee por primera vez durante un incidente no es un procedimiento: es una hipótesis.

## §7 · Resumen ejecutable

```
PREVIEW_ROLLBACK_READY = YES

RETIRAR_PREVIEW        : vercel rm <deployment>              (nunca 'vercel remove <project>')
VOLVER_AL_ANTERIOR     : vercel build + vercel deploy --prebuilt   |   vercel redeploy <id>
PROHIBIDO_EN_G1        : vercel rollback · vercel promote · vercel alias set · --prod
PRODUCTION_TOUCHED     = NO
EVIDENCIA_CONSERVADA   = obligatoria (inspect + verifier + rollback.json)
```

