# CHACTIVO V2 — R2_5 Stage A V3 Production Apply

Owner: Daniel · Proyecto `uvggszuvxdrdbaaedqyr` · Stage A SAFE_BACKEND_SURFACES.

## Resultado

**R2_5_STAGE_A_APPLIED; R2_5_STAGE_A_POSTSTATE_PASS; READY_FOR_R2_5_STAGE_B_PREPARATION.** Daniel autorizó una única invocación del candidato V3 congelado. El preflight fresco pasó y la ejecución terminó con exit code 0. La recaptura independiente confirma las dos funciones seguras y el delta esperado. No se ejecutó rollback ni hubo retry.

No se emiten `R2_5_APPLIED`, `R2_5_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` o `PRODUCTION_READY`. Stage B queda disponible para preparación separada; no se ejecutó ni se autoriza por este apply.

## Artefacto y transporte

| Control | Resultado |
|---|---|
| Candidato | `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_EXECUTABLE_V3.sql` |
| Tamaño / SHA-256 | 8032 bytes / `e32fbc6b27841ba039645e5c4ccca527629d966aa5012f8fa31487c4dee8f892` |
| Rollback | 1620 bytes / `4b015cbe37bc4b76744a12000255ba3d851c5e6e573fa515a1fed61c1822ff2e`; no ejecutado |
| Conexión | Pooler PostgreSQL con `sslmode=verify-full`, CA oficial |
| CA PEM SHA-256 | `700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7` |
| Wrappers o transformación | 0 |

Los bytes del candidato coincidieron antes, durante y después. No se usaron SQL alternativos, fixtures, RPC de negocio ni credenciales en argumentos o logs.

## Preflight y ejecución

La captura REPEATABLE READ READ ONLY previa fue `2026-10-24T02:06:59.587817+00:00`, con catálogo SHA-256 `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da`, cero filas de negocio y cero mutaciones.

La invocación única comenzó `2026-10-24T02:07:04.843472+00:00` y terminó `2026-10-24T02:07:08.304740+00:00`, exit code 0. stdout SHA-256 `7eb70257593da06f682a3ddda54a9d260d4fc514f645237f5ca74b08f8da61a6`; stderr vacío, SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.

Las guardas confirmaron proyecto, versión/OIDs, fingerprints V3 de R2_4, R2_1, PUBLIC_USERS_P0, R2_2, R2_3, R2_4, B01 y PROFILES_F1, y ausencia previa de las funciones Stage A. La autorización quedó consumida por esta única invocación.

## Postestado independiente

La recaptura independiente de `2026-10-24T02:07:16.999085+00:00` obtuvo catálogo SHA-256 `02cc0e28fd816054c1386e9baca4e65acb0ce917827ddd2af8c97eecb3e184a1`. La comprobación suplementaria terminó con exit code 0 a `2026-10-24T02:07:24.708995+00:00`.

| Superficie | Resultado |
|---|---|
| `r25_safe_profile_read(uuid,uuid)` | Existe, owner postgres, SECURITY DEFINER, `search_path=public,pg_temp` |
| `r25_safe_presence_read(uuid)` | Existe, owner postgres, SECURITY DEFINER, `search_path=public,pg_temp` |
| EXECUTE anon | false en ambas |
| EXECUTE authenticated/service_role | true en ambas |
| `profiles_public_read` | Presente |
| `room_presence_select_public` | Presente |
| INSERT cliente en notifications | Denegado para anon/authenticated |
| INSERT cliente en public.users | Denegado para anon/authenticated |
| UPDATE/DELETE de private_messages para authenticated | Preservados |
| B01 dos UUID | SHA-256 `10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc`, sin cambio |

La superficie de perfil devuelve `city` opcional y conserva los filtros de visibilidad y bloqueo bilateral según el candidato; presencia expone estados derivados y excluye campos raw. Las políticas raw permanecen deliberadamente intactas. No se retiraron lecturas raw ni se migraron callers.

## Límites y cierre

Contadores: apply=1; retry=0; rollback=0; mutaciones productivas=1 transacción delimitada; filas de negocio leídas=0; fixtures=0; RPC de negocio=0; Stage B/C=0; frontend/deploy/commit/push=0. La QA HTTP/Auth/JWT productiva, Realtime delivery y regresiones de callers quedan pendientes antes de retirar raw reads.

Cualquier rollback requiere autorización explícita nueva de Daniel y una guarda del postestado actual. Stage A queda aplicado y verificado; el siguiente trabajo permitido es preparar Stage B bajo su propio gate.

**Estados:** `R2_5_STAGE_A_APPLIED`; `R2_5_STAGE_A_POSTSTATE_PASS`; `READY_FOR_R2_5_STAGE_B_PREPARATION`.
