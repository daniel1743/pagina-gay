# CHACTIVO V2 — R2_5 Stage A V3 Production Apply Gate

Owner: Daniel · Proyecto `uvggszuvxdrdbaaedqyr` · Fase R2 · Stage A SAFE_BACKEND_SURFACES.

## Resultado

**R2_5_STAGE_A_V3_PRODUCTION_APPLY_GATE_READ_ONLY_PASS; AWAITING_NEW_EXPLICIT_OWNER_PRODUCTION_AUTHORIZATION.** Se realizó únicamente una recaptura y comprobación de catálogo en modo `REPEATABLE READ READ ONLY`. El catálogo fresco fue capturado el **2026-10-24T01:57:35.777530+00:00** y su hash servidor es `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da`.

La autenticación PostgreSQL utilizó TLS `verify-full` por el pooler y la CA oficial (PEM SHA-256 `700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7`). La consulta de fingerprints terminó con exit code 0 y confirmó el manifiesto V3. La comprobación suplementaria confirmó que las dos funciones Stage A todavía no existen, que R2_1 mantiene cerrado el INSERT cliente de notifications y que public.users mantiene cerrado el INSERT cliente de anon/authenticated. No se leyeron filas de negocio.

## Identidad congelada

| Artefacto | Bytes | SHA-256 |
|---|---:|---|
| `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_EXECUTABLE_V3.sql` | 8032 | `e32fbc6b27841ba039645e5c4ccca527629d966aa5012f8fa31487c4dee8f892` |
| `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_ROLLBACK_V3.sql` | 1620 | `4b015cbe37bc4b76744a12000255ba3d851c5e6e573fa515a1fed61c1822ff2e` |

Los bytes coinciden con los artefactos certificados y siguen congelados. El rollback no está autorizado.

## Gates preservados

Los fingerprints completos V3 observados coinciden con el guard manifest:

- `respond_private_request`: `39e22f9dba685833f0bd5e6e9100c837d8d945e3e76707f967fa969d76b884d6`
- `send_private_message`: `87ac9fde3b110f505e71a1781a864a931e88eadfb1f173234d0576bc91fb7f02`
- `send_private_request`: `955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad`

R2_1, PUBLIC_USERS_P0, R2_2, R2_3, R2_4, B01 y PROFILES_F1 quedan preservados en el alcance recapturado. Stage A continúa pendiente: `r25_safe_profile_read` y `r25_safe_presence_read` no existen todavía. Las políticas raw `profiles_public_read` y `room_presence_select_public` no fueron tocadas.

## Límite de autorización

**No se ejecutó el candidato V3. No se ejecutó rollback.** Apply invocado=0, rollback invocado=0, mutaciones productivas=0, fixtures=0, filas de negocio leídas=0. La autorización de producción del packet es explícitamente `false`; no se infiere de V1/V2 ni de la preparación certificada. Stage B, Stage C, R3, commit, push y deploy permanecen fuera de alcance.

Una continuación requiere una autorización nueva y explícita de Daniel para una única invocación del archivo exacto de 8032 bytes y SHA-256 indicado, seguida de recaptura independiente del postestado. Cualquier mismatch futuro debe detenerse antes de invocar.

**Estados:** `R2_5_STAGE_A_V3_GUARD_MANIFEST_CERTIFIED`; `R2_5_STAGE_A_EXECUTABLE_V3_CANDIDATE_CERTIFIED`; `READY_FOR_NEW_EXPLICIT_R2_5_STAGE_A_V3_PRODUCTION_APPLY_AUTHORIZATION`.
