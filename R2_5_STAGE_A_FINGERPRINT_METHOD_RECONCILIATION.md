# R2_5 Stage A — Reconciliación de fingerprints

V1 comparó sólo `prosrc` y esperaba `d58fa2...de75a7`. La metodología V3 de R2_4 calcula una huella SHA-256 determinista sobre schema, nombre, firma, retorno, lenguaje, owner, flags de seguridad, volatilidad, configuración, cuerpo normalizado, ACL y EXECUTE efectivo de roles ordenados.

Los valores V3 actuales coinciden con el postestado R2_4 certificado: respond `7368c225...e15cc`, send message `7e073354...0cbba` y send request `955e1e71...9011ad`. La discrepancia V1 es un error de referencia del guard, no drift funcional demostrado. V1 queda congelado; V2 usa la huella completa.
