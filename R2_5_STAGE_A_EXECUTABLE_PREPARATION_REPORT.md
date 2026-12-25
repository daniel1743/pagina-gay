# CHACTIVO V2 — R2_5 Stage A Executable Preparation

Owner Daniel · Proyecto `uvggszuvxdrdbaaedqyr` · Fase R2 · modo `READ_ONLY_PRODUCTION_RECAPTURE_PLUS_LOCAL_EXECUTABLE_PREPARATION`.

## Resultado

**R2_5_STAGE_A_EXECUTABLE_CANDIDATE_CERTIFIED; R2_5_STAGE_A_ROLLBACK_PREPARED; READY_FOR_EXPLICIT_R2_5_STAGE_A_PRODUCTION_APPLY_AUTHORIZATION.**

El catálogo productivo se recapturó en REPEATABLE READ READ ONLY y conservó el hash `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da4` en `2026-10-23T18:10:32.56491+00:00`. El candidato añade únicamente las dos superficies seguras aprobadas, con `city` opcional en perfil y presencia derivada. Mantiene filtros `profile_visible` y bloqueo bilateral, excluye `comuna`, `last_seen_at` e `in_private_with`, y concede ejecución sólo a `authenticated` y `service_role`. Las lecturas raw permanecen deliberadamente intactas.

Producción no fue modificada: DDL/DML/GRANT/REVOKE/policy mutation/RPC/fixtures/deploy/frontend/commit/push = 0. R2_1, PUBLIC_USERS_P0, R2_2, R2_3, R2_4, B01 y PROFILES_F1 quedaron dentro de la recaptura y de las guardas.

## Artefactos congelados

| Uso | Archivo | Bytes | SHA-256 |
|---|---|---:|---|
| Apply candidato | `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_EXECUTABLE_V1.sql` | 6632 | `058216b1035e0cef9ab10e9b8d86cc67e24e1f95d499ef8149e319f534f440b9` |
| Rollback | `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_ROLLBACK_V1.sql` | 1620 | `06f9180100691702d93b349fdc3b670b3b4735c7f05e7820c660be1d446f3a98` |

Los bytes son exactos y no deben editarse ni envolverse. El candidato usa fingerprints SHA-256 normalizados de `pg_proc.prosrc` y comprobaciones postestado de firma, seguridad, `search_path`, privilegios y catálogo; no depende de MD5 textual sensible al deparser. El rollback sólo elimina las dos funciones Stage A y verifica que las políticas raw continúan presentes.

## Ensayo aislado

El cluster temporal PostgreSQL 17.11 aplicó el binding local una vez y ejecutó el rollback una vez. Pasaron la matriz de perfil, `city` nullable, presencia `ACTIVE_NOW`/`ACTIVE_RECENTLY`/`NO_STATUS`, filtros de visibilidad, bloqueo bilateral, exclusión de campos sensibles y regresiones R2_4. Las fixtures se revirtieron; las 19 tablas quedaron sin filas y el servidor propio quedó apagado. La evidencia se preserva en `C:\Users\Lenovo\AppData\Local\Temp\chactivo-v2-r2-5-stage-a-20261023`.

## Contrato postestado y límites

Después de un futuro apply autorizado deben existir `r25_safe_profile_read(uuid,uuid)` y `r25_safe_presence_read(uuid)`, con owner `postgres`, `SECURITY DEFINER`, `search_path = public, pg_temp`, `anon` sin EXECUTE y `authenticated/service_role` con EXECUTE. Deben seguir presentes `profiles_public_read` y `room_presence_select_public`; Stage A no retira raw reads ni despliega callers. Stage B y Stage C son sólo referencias pendientes.

La QA productiva HTTP/Auth/JWT y la entrega Realtime no fueron ejecutadas. Este paquete no emite `R2_5_STAGE_A_APPLIED`, `R2_5_APPLIED`, `R2_5_POSTSTATE_PASS`, `R2_5_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` ni `PRODUCTION_READY`. El siguiente paso requiere autorización explícita de Daniel para un único apply del hash exacto del candidato, recaptura fresca y postestado independiente.

**Estados finales:** `R2_5_STAGE_A_EXECUTABLE_CANDIDATE_CERTIFIED`; `R2_5_STAGE_A_ROLLBACK_PREPARED`; `READY_FOR_EXPLICIT_R2_5_STAGE_A_PRODUCTION_APPLY_AUTHORIZATION`.
