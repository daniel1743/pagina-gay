# R2_4 — Forensics de integridad del artefacto

**Estado:** recertificación local; producción sin mutaciones.

La detención anterior fue correcta: el candidato observado tenía 12.087 bytes y SHA-256 `ae761051263910826eb8d3fd0a7123ae74a31dbae15a152f2d43c8eebee03835`, mientras el packet declaraba 11.942 bytes. La inspección binaria muestra 145 pares CRLF, sin BOM y LF final. Al normalizar exclusivamente CRLF→LF se obtienen 11.942 bytes y SHA-256 `598f386bd68b7bcce396bb821853a722e7044210f4baf89ba7f962d9d2336537`.

La causa fue una mezcla de representaciones: el tamaño del packet correspondía al buffer LF, pero el hash observado correspondía al archivo CRLF. No es colisión ni drift SQL. Se regeneró V2 desde un único buffer UTF-8 LF, sin alterar statements, guards, orden, comentarios ni semántica.

| Artefacto | Bytes | SHA-256 |
|---|---:|---|
| `R2_4_COMBINED_RPC_DML_EXECUTABLE_V2.sql` | 11.942 | `598f386bd68b7bcce396bb821853a722e7044210f4baf89ba7f962d9d2336537` |
| `R2_4_COMBINED_RPC_DML_EXECUTABLE_V2_ROLLBACK.sql` | 8.996 | `d72d5fc5186962305176a79e88ddb31a95459dcd23e44483ed925f403fa3ec48` |

Ambos son UTF-8, LF-only, sin BOM y con LF final. Los bytes quedan congelados; cualquier cambio exige nuevo hash, revisión y QA.

No se ejecutó producción, no se ejecutó rollback y no se consumió la autorización anterior.
