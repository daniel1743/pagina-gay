# CHACTIVO V2 — R2_4 V3 Recertification Report

## Resultado

**R2_4_V3_STABLE_FUNCTION_FINGERPRINT_CERTIFIED; R2_4_COMBINED_V3_EXECUTABLE_CANDIDATE_CERTIFIED; READY_FOR_NEW_EXPLICIT_R2_4_V3_PRODUCTION_APPLY_AUTHORIZATION.** Producción no fue modificada. No se ejecutó V3, V2 ni rollback productivo.

## Hallazgo resuelto

Las detenciones V2 no demostraron drift funcional. `pg_get_functiondef` produjo MD5 distintos de la representación textual usada en capturas API para `send_private_request` y `respond_private_request`. La diferencia es de canonicalización/deparser, no una razón válida para cambiar un hash esperado a ciegas.

V3 usa una expresión catalog-based determinista y única para certificación y runtime. Incluye firma, retorno, lenguaje, owner, SECURITY DEFINER, volatilidad/flags, search_path, cuerpo normalizado a LF y ACL/EXECUTE efectivo. Los fingerprints frescos se capturaron con PostgreSQL 17.6, TLS `verify-full`, proyecto `uvggszuvxdrdbaaedqyr` y catálogo `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`.

## Artefactos

- Apply: 15.828 bytes, SHA-256 `e26a831cb3cfae2e906b0721b62e66f1dee235a99a981145df31279117ce22cd`.
- Rollback: 10.536 bytes, SHA-256 `d5503f3caf8b1277f18a00f8e26516622194801312dc8f44c1ec266614162c19`.

La QA aislada reprodujo el delta combinado, pasó RPC positivos/negativos, DML denegado con `42501`, controles de binding y rollback. Las fixtures terminaron en ROLLBACK y el cluster fue apagado. No se ejecutó transporte HTTP/Auth/JWT productivo.

## Estado

`R2_4_V3_STABLE_FUNCTION_FINGERPRINT_CERTIFIED`  
`R2_4_COMBINED_V3_EXECUTABLE_CANDIDATE_CERTIFIED`  
`READY_FOR_NEW_EXPLICIT_R2_4_V3_PRODUCTION_APPLY_AUTHORIZATION`

No se emiten `R2_4_APPLIED`, `R2_4_POSTSTATE_PASS`, `R2_4_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` o `PRODUCTION_READY`.
