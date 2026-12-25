# R2_4 — Forensics de hashes de funciones

La captura fresca read-only del 2026-10-23T15:24:45.856604Z conserva el catálogo `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`.

| Función | MD5 directo de texto normalizado | SHA-256 fuente normalizada |
|---|---|---|
| `respond_private_request` | `59747d84c027785adc7b07119515aca6` | `d4c0a9579928dad2c429be63091121be211c42fe6396499f56b22d2589618a93` |
| `send_private_message` | `dfe81bf1ae5f2b09abf41e4ebe17d173` | `33f2f2e5ff5ff27940ba28204cb7cbbdbee1682b4a8596f1123ea397baafd356` |
| `send_private_request` | `fe6118766be17a39e064f728d140366c` | `383da8b2a12422584198ffe1c34ecda784d069fe2fabcfbb54a60a2080a2c73` |

El MD5 esperado antiguo de `respond_private_request`, `597f750a610b812122fc5ecc7b2fe966`, procede del texto producido por `pg_get_functiondef`/deparser en la reproducción local (inserta espaciado o líneas distintas). El texto semántico de la captura API coincide; por tanto no se observó drift productivo. Es una discrepancia de canonicalización entre dos representaciones, no una modificación remota.

La misma diferencia se verificó para `send_private_request`: la reproducción deparser local produce `2f38cca3d325652846ab94a4aee513ed`, usado sólo en la copia QA vinculada. El candidato productivo V2 conserva `fe611...`, que corresponde a la captura actual. `send_private_message` coincide directamente.

La guard de producción se mantiene estricta: cualquier MD5 distinto aborta antes de mutar. No se relajó ninguna guarda ni se ejecutó SQL productivo.

