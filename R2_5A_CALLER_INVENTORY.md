# R2_5A — Inventario de callers y migración local

La recaptura del 2026-10-23 confirmó que los callers de perfiles, discovery, hidratación de autores y presencia leen relaciones raw. El mínimo cambio es un adapter central que traduzca `safe_profile_public` y `safe_presence_derived` a los modelos consumidos por la UI; no se hacen checks de block en componentes.

| Clase | Fuente actual | Superficie segura | Cambio |
|---|---|---|---|
| Perfil público | `profiles` SELECT | `r25_safe_profile_read` | Adapter de payload |
| Perfil propio | `profiles` own read/update | self path separado | Adapter propio |
| Discovery | consultas people/profile | profile safe + block predicate | Query adapter |
| Presencia | `room_presence` raw | `r25_safe_presence_read` | Adapter; elimina campos raw |
| Chat histórico | author/profile hydration | identidad histórica mínima | Evitar live profile fetch tras block |
| Mensajes nuevos | RPC R2_4 | RPC existente | Sin cambio |

Los archivos de frontend no se modificaron. La migración productiva requiere desplegar primero las superficies backend, luego el adapter y finalmente retirar raw reads.
