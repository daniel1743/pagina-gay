# R2_4 — Packet para autorización explícita

Estado: **PREPARADO; PRODUCCIÓN NOT_APPLIED**.

| Artefacto | Bytes | SHA-256 |
|---|---:|---|
| `R2_4_COMBINED_RPC_DML_EXECUTABLE.sql` | 11942 | `ae761051263910826eb8d3fd0a7123ae74a31dbae15a152f2d43c8eebee03835` |
| `R2_4_COMBINED_RPC_DML_EXECUTABLE_ROLLBACK.sql` | 9146 | `35c84d6b3df461befa6cbdf9b53461c073f8c9cd122d3a3c83355461d3f038bb` |

Captura fresca: `2026-10-23T15:08:04.624965+00:00`. Catálogo JSONB hash: `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`. Proyecto exacto: `uvggszuvxdrdbaaedqyr`.

El delta es exactamente la instalación de `respond_private_request` y `send_private_message` R2_4A, seguida de los dos REVOKE DML descritos. La QA aislada de RPC, denegación directa, rollback y controles negativos pasó. No se ejecutó ninguno de los dos archivos en producción.

Este packet **no autoriza el apply**. Cualquier ejecución futura requiere autorización explícita nueva de Daniel, recaptura fresca, TLS `verify-full`, envío único sin retry y postestado independiente. El rollback reabre vulnerabilidades y también requiere autorización separada.

La certificaci�n local usa una vinculaci�n de QA separada; el archivo con estos hashes es el �nico candidato ligado a producci�n y no fue ejecutado.
