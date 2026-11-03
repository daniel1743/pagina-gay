# CHACTIVO V2 - R2_5 Stage A V3 Preparation

**R2_5_STAGE_A_V2_INTERNAL_GUARD_ROOT_CAUSE_RESOLVED; R2_5_STAGE_A_V3_GUARD_MANIFEST_CERTIFIED; R2_5_STAGE_A_EXECUTABLE_V3_CANDIDATE_CERTIFIED; R2_5_STAGE_A_ROLLBACK_V3_PREPARED; READY_FOR_NEW_EXPLICIT_R2_5_STAGE_A_V3_PRODUCTION_APPLY_AUTHORIZATION.**

V1 y V2 permanecen congelados. V3 cambia unicamente los fingerprints internos a los valores post-R2_4 certificados; la superficie funcional Stage A permanece igual.

| Artefacto | Bytes | SHA-256 |
|---|---:|---|
| R2_5_STAGE_A_SAFE_BACKEND_SURFACES_EXECUTABLE_V3.sql | 8032 | e32fbc6b27841ba039645e5c4ccca527629d966aa5012f8fa31487c4dee8f892 |
| R2_5_STAGE_A_SAFE_BACKEND_SURFACES_ROLLBACK_V3.sql | 1620 | 4b015cbe37bc4b76744a12000255ba3d851c5e6e573fa515a1fed61c1822ff2e |

La QA aislada V3 paso apply, matriz Stage A, regresiones R2_4 y rollback, con fixtures revertidas y cluster apagado. Produccion no fue modificada. V3 requiere autorizacion nueva de Daniel.
