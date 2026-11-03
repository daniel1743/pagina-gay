# CHACTIVO V2 — R2_4 Combined V2 Authorization Packet

**Estado: PREPARADO; PRODUCCIÓN NOT_APPLIED.**

Candidato exacto para una futura decisión separada:

| Uso | Archivo | Bytes | SHA-256 |
|---|---|---:|---|
| Apply | `R2_4_COMBINED_RPC_DML_EXECUTABLE_V2.sql` | 11.942 | `598f386bd68b7bcce396bb821853a722e7044210f4baf89ba7f962d9d2336537` |
| Rollback (decisión separada) | `R2_4_COMBINED_RPC_DML_EXECUTABLE_V2_ROLLBACK.sql` | 8.996 | `d72d5fc5186962305176a79e88ddb31a95459dcd23e44483ed925f403fa3ec48` |

La recaptura fresca es del proyecto `uvggszuvxdrdbaaedqyr`, catálogo `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`. La QA aislada pasó los RPC reparados con DML cliente cerrado, los cuatro SQLSTATE 42501 esperados, controles de destino/hash y rollback local. La copia QA tuvo binding propio; no es el archivo productivo.

La autorización anterior no se reutiliza: el intento previo fue detenido antes de invocar el candidato. Esta recertificación no autoriza apply. Una futura ejecución requiere autorización explícita nueva de Daniel para **un único apply del hash exacto**, recaptura fresca, TLS `verify-full`, confirmación HTTPS del proyecto, guards completas y conexión independiente postcommit. No hay retry automático.

El rollback no queda autorizado por anticipado y reabre deliberadamente la superficie vulnerable. No se emiten R2_4_APPLIED, R2_4_COMPLETE, PRIVATE_CHAT_READY ni PRODUCTION_READY.
