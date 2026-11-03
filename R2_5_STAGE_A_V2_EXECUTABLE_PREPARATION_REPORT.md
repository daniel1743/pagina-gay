# CHACTIVO V2 — R2_5 Stage A V2 Candidate Preparation

**R2_5_STAGE_A_V1_GUARD_ROOT_CAUSE_RESOLVED; R2_4_PRODUCTION_STATE_RECERTIFIED_FOR_STAGE_A; R2_5_STAGE_A_EXECUTABLE_V2_CANDIDATE_CERTIFIED; R2_5_STAGE_A_ROLLBACK_V2_PREPARED; READY_FOR_NEW_EXPLICIT_R2_5_STAGE_A_V2_PRODUCTION_APPLY_AUTHORIZATION.**

La recaptura read-only confirma que la discrepancia V1 era un guard source-only obsoleto. Los fingerprints V3 completos y la semántica R2_4 coinciden con la certificación previa. V1 permanece intacto y no se reintentó.

| Artefacto | Bytes | SHA-256 |
|---|---:|---|
| `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_EXECUTABLE_V2.sql` | 8032 | `f707d012597e878c6162061c61f1463349b501187b8b3439c05fdf106fa2dc49` |
| `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_ROLLBACK_V2.sql` | 1620 | `8ad8d1e80399e3ea63f0a4b7280927f1afe72ba330a0d820c78590862704c062` |

V2 sólo reemplaza los guards R2_4 por fingerprints V3 deterministas. Mantiene las dos superficies safe-read, `city` opcional, filtros de visibilidad/bloqueo, exclusión de campos sensibles y políticas raw intactas.

El ensayo aislado V2 pasó apply, matriz Stage A, regresiones R2_4 y rollback; las fixtures quedaron revertidas y el cluster está apagado. Producción no fue modificada. V2 requiere autorización nueva y separada de Daniel.

No se emiten `R2_5_STAGE_A_APPLIED`, `R2_5_STAGE_A_POSTSTATE_PASS`, `READY_FOR_R2_5_STAGE_B_PREPARATION`, `R2_5_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` o `PRODUCTION_READY`.
