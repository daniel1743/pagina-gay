# PURGE AND EXPIRY DEBT

```
clasificación: POSTLAUNCH / OPERATIONS DEBT
efecto sobre V2.0: NO ES BLOQUEANTE POR SÍ MISMO
```

No se inventa TTL, ni purga, ni borrado automático. Se documenta lo que el
contrato **hace** y lo que deja al operador.

## 1. Lo que existe (y lo que no)

| Mecanismo | ¿Existe? | Evidencia |
|---|---|---|
| Expiración de versión de foto (columna/TTL/job/RPC) | **NO** | `profile_photo_versions` no tiene columna de expiración; `expiryOrCleanupRpcs = []` |
| Purga automática de versiones `retired` | **NO** | `retired` es terminal; no hay daemon |
| Borrado automático de derivados | **NO** | `maintenance.ts` nunca planifica `blurred_path` |
| Borrado automático de filas DB | **NO** | La fila `retired` se conserva |
| Barrido de `failed` / `pending_upload` / `processing` | Existe como plan del operador, no automático | `--sweep` (dry-run) / `--sweep --apply --profile` |
| Purga física del original retirado | Existe y es **opt-in** | `--purge-retired` |
| Expiración de grant de reveal | Existe, **perezosa** | `expires_at = coalesce(p_expires_at, now() + interval '7 days')`; TTL 604 800 s |
| Estado `expired` escrito por alguien | **NO** | Declarado, sin writer; 0 filas observadas |
| Barrido de grants expirados | **NO** | Se aplican en tiempo de autorización |

## 2. Contrato de `--purge-retired`

```
bun tools/photo-worker/worker.ts --sweep --apply \
  --profile <uuid> [--older-than-minutes <n>] [--purge-retired]
```

| Garantía | Valor |
|---|---|
| Global / sin perfil | **imposible**: `--apply` exige `--profile` |
| Alcance | sólo el perfil indicado |
| Qué borra | **sólo el original** de versiones `retired` |
| Qué conserva | el **derivado borroso** de la versión retirada |
| Qué conserva | la **fila DB** `retired` |
| Efecto sobre `original_path` | queda **colgando** (apunta a un objeto inexistente) |
| Reparación automática | **NO**: el orphan scan lo reporta como `db_row_without_object` con `autoDelete:false`, `autoRepair:false` |
| Idempotencia | sí: una segunda pasada planifica 0 acciones |
| Visibilidad del borrado | **eventual** (~37 s observados en QA hasta que un GET devuelve 400) |

## 3. Consecuencias operativas (deuda)

| # | Deuda | Impacto | Severidad | Mitigación |
|---:|---|---|---|---|
| D1 | Crecimiento de Storage por originales retirados | coste de almacenamiento y copias de seguridad | BAJA | Purga operativa opt-in por perfil, programada por el dueño cuando decida |
| D2 | Derivados nunca se borran | coste menor (derivado ~2–15 KB vs original) | MUY BAJA | Aceptado por contrato; si un día se quiere, es un cambio de contrato, no una "optimización" |
| D3 | Filas `retired` permanecen | tabla crece; historial conservado | BAJA | Aceptado; no hay borrado de filas |
| D4 | `original_path` colgando tras purga | datos incoherentes DB↔Storage | BAJA | Orphan scan read-only; documentado; no auto-repara |
| D5 | Grants expirados siguen `granted` | apariencia de permiso que ya no lo es | BAJA | Autorización perezosa es la fuente de verdad; no hay UI que prometa lo contrario |
| D6 | `expired` declarado sin writer | estado muerto en el modelo | MUY BAJA | Documentado; no se usa |
| D7 | Borrado de Storage con visibilidad eventual | un GET directo con `service_role` puede devolver bytes ~37 s | MEDIA (sólo service_role) | Ningún path de usuario firma tras el retiro; el único acceso posible es service_role o URL pre-firmada ≤ 30 s |
| D8 | URL firmada pre-existente ≤ 30 s | bytes entregables tras reemplazo/bloqueo | MEDIA | Limitación declarada; Reveal V2.1 |

## 4. Riesgo MVP concreto encontrado

**Ninguno nuevo.** Se revisó explícitamente:

- ¿Puede un usuario recuperar la foto retirada por un path de producto? **NO**
  (authorize, handler, blur, VM y Storage directo denegados; sólo la ventana
  pre-firmada ≤ 30 s).
- ¿Puede la purga afectar a la foto activa? **NO** (sólo `retired` del perfil
  indicado; el planner filtra por perfil y por estado).
- ¿Puede la idempotencia borrar algo vivo? **NO** (segunda pasada: 0 acciones).
- ¿La ausencia de expiración rompe un flujo del producto? **NO**: el producto no
  promete expiración en V2.0.
- ¿La visibilidad eventual de Storage rompe la autorización? **NO**: la
  autorización es DB, inmediata.

Se nombra aparte un riesgo **operativo**, no de producto:

```
OPERATIONS_DEBT_O1 = no hay purga programada; el disco crece hasta que el
                     dueño ejecute --purge-retired por perfil.
```

## 5. Reglas para la ventana y para después

1. **No** ejecutar `--purge-retired` en la ventana de promoción. La ventana
   verifica el pipeline; la purga es post-lanzamiento.
2. **No** ejecutar `--sweep --apply` sin `--profile`.
3. **No** borrar filas `retired` para "limpiar".
4. **No** borrar derivados para "ahorrar".
5. Si se decide una política de retención, se escribe como contrato nuevo
   (columna/job/RPC) con su propio gate; no se improvisa en operaciones.

## 6. Clasificación final

```
PURGE_DEBT_CLASS       = POSTLAUNCH / OPERATIONS DEBT
V2_0_BLOCKER           = NO
CONCRETE_MVP_RISK      = NONE_FOUND
NEW_TTL_INVENTED       = NO
NEW_PURGE_INVENTED     = NO
AUTO_DELETE_ASSUMED    = NO
```
