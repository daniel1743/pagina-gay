# CHACTIVO V2 — R2_4 V2 Production Apply Report

Owner: Daniel · Proyecto `uvggszuvxdrdbaaedqyr` · modo `AUTHORIZED_SINGLE_PRODUCTION_APPLY`.

## Resultado

**STOP_CANDIDATE_GUARD_FAILURE_NO_COMMIT.** La autorización explícita fue recibida y se invocó exactamente una vez el archivo original de 11.942 bytes con SHA-256 `598f386bd68b7bcce396bb821853a722e7044210f4baf89ba7f962d9d2336537`. La guarda previa de `send_private_request` abortó antes de cualquier mutación.

La recaptura independiente read-only conserva exactamente el hash de catálogo `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`; por tanto no hubo `CREATE OR REPLACE`, `REVOKE`, `GRANT`, `COMMIT` ni cambio productivo. No se ejecutó rollback.

## Causa exacta

El candidato exige que `md5(replace(pg_get_functiondef('public.send_private_request(uuid,text)'::regprocedure), E'\r\n', E'\n'))` sea `fe6118766be17a39e064f728d140366c`. La lectura fresca por la misma ruta TLS y PostgreSQL devuelve `2f38cca3d325652846ab94a4aee513ed`. La discrepancia se detectó en la guarda del candidato, antes de los statements de mutación. El archivo no se editó ni se regeneró.

La diferencia previa de `respond_private_request` queda igualmente documentada; en esta ejecución no fue el impedimento. El resultado no certifica drift funcional ni autoriza sustituir el hash.

## Evidencia de transporte y conteos

La captura fresca fue REPEATABLE READ READ ONLY, con proyecto confirmado por HTTPS y libpq `sslmode=verify-full`, TLS 1.3 y CA oficial SHA-256 `700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7`.

Apply invocado: 1. Reintentos: 0. Rollback: 0. Mutaciones productivas: 0. El catálogo posterior independiente coincide con el preestado.

## Cierre

No se emiten `R2_4_APPLIED`, `R2_4_POSTSTATE_PASS`, `R2_4_COMPLETE`, `R2_4_RPC_RUNTIME_DEBT_CLOSED`, `R2_4_DIRECT_DML_BYPASS_CLOSED` ni `READY_FOR_NEXT_R2_SECURITY_GATE`. La autorización consumida no permite un segundo intento. Corresponde preparar una nueva versión, con nuevo hash, revisión y QA, sólo mediante una autorización posterior separada.
