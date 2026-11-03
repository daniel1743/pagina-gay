# R2_4 V3 — Authorization Packet

**PREPARADO; PRODUCCIÓN NOT_APPLIED.**

| Uso | Archivo | Bytes | SHA-256 |
|---|---|---:|---|
| Apply | `R2_4_COMBINED_RPC_DML_EXECUTABLE_V3.sql` | 15.828 | `e26a831cb3cfae2e906b0721b62e66f1dee235a99a981145df31279117ce22cd` |
| Rollback separado | `R2_4_COMBINED_RPC_DML_EXECUTABLE_V3_ROLLBACK.sql` | 10.536 | `d5503f3caf8b1277f18a00f8e26516622194801312dc8f44c1ec266614162c19` |

V3 reemplaza los fingerprints deparser inestables por la especificación catalog-based de `R2_4_V3_STABLE_FINGERPRINT_SPEC.md`. El alcance de negocio no cambia: repara `respond_private_request` y `send_private_message`, preserva `send_private_request` y revoca únicamente el DML cliente certificado.

QA aislada: PASS para apply, RPC, denegaciones 42501, preservación UPDATE/DELETE y ciclo de rollback. Los bytes están congelados y verificados después de escritura. Producción no fue modificada.

Este packet no autoriza apply. Cualquier ejecución requiere autorización explícita nueva de Daniel para el hash exacto, recaptura fresca, TLS `verify-full`, guards completas y verificación postcommit independiente. El rollback requiere autorización separada.
