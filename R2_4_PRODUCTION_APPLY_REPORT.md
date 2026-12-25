# CHACTIVO V2 — R2_4 Production Apply

## Resultado

**STOP_ARTIFACT_INTEGRITY_GUARD_NO_APPLY.** La recaptura read-only fresca confirmó el proyecto `uvggszuvxdrdbaaedqyr` y el catálogo hash `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`, pero la guarda obligatoria detuvo el flujo antes de invocar `psql`.

El archivo presente `R2_4_COMBINED_RPC_DML_EXECUTABLE.sql` mide **12.087 bytes** y tiene SHA-256 `ae761051263910826eb8d3fd0a7123ae74a31dbae15a152f2d43c8eebee03835`; la autorización exige **11.942 bytes** con ese mismo hash. El hash coincide por casualidad de contenido parcial, pero el tamaño exacto autorizado no coincide, por lo que el artefacto no puede ejecutarse bajo esta autorización.

Además, la definición fresca de `respond_private_request` produce MD5 `59747d84c027785adc7b07119515aca6`, mientras el packet exige `597f750a610b812122fc5ecc7b2fe966`. Las demás definiciones comprobadas coinciden con sus valores declarados. Esto requiere regeneración/revisión del candidato y una nueva autorización; no se retiró ninguna guarda.

## Contadores

Apply intentado: **0** · invocaciones `psql` productivas: **0** · reintentos: **0** · rollback: **0** · DDL/DML/GRANT/REVOKE: **0** · RPC productivo: **0** · filas de negocio leídas: **0**.

No se modificó el candidato, no se ejecutó rollback y no se emitió postestado productivo. El archivo y el rollback autorizado permanecen intactos. No se emiten `R2_4_APPLIED`, `R2_4_POSTSTATE_PASS`, `R2_4_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` o `PRODUCTION_READY`.

La siguiente acción requiere que Daniel reciba una nueva versión exactamente hasheada del candidato y autorice un nuevo intento. Esta autorización quedó sin consumir porque el apply no fue invocado.
