# CHACTIVO V2 — Verificación posterior a la revocación manual del propietario

Owner: Daniel. Encargo `CHACTIVO_V2_AI_POST_OWNER_REVOCATION_VERIFICATION`. Fase **SECURITY_P0**, modo **READ_ONLY_POSTREVOCATION_VERIFICATION**. Pasada independiente: **2026-10-22T22:26:36Z** (19:26:36 America/Santiago).

> **Regla de redacción cumplida.** No se imprimió, almacenó, copió ni transmitió ningún valor de credencial. La identificación usa proveedor, SHA-256, activo, offset de byte y longitud. No se llamó a ningún proveedor, ni siquiera para comprobar si una clave sigue viva.

## 1. Veredicto

**`AI_PUBLIC_CREDENTIALS_NEUTRALIZED` · `AI_CREDENTIAL_INCIDENT_CONTAINED` · `READY_FOR_AI_SERVER_ADAPTER_AND_CLEAN_DEPLOYMENT_DESIGN`**

Residual declarado, no bloqueante: **`OPENAI_LOCAL_CANDIDATE_IDENTITY_UNRESOLVED`**.

**No** se emiten `AI_SERVER_ADAPTER_READY`, `PRODUCTION_READY` ni `R2_COMPLETE`.

El incidente de credenciales **públicas** queda contenido: las tres claves con presencia pública están revocadas por el propietario y ninguna referencia cliente a secretos de proveedor sigue viva. La identidad del cuarto candidato —local, nunca publicado— sigue sin resolver y por eso **no** se declara el cierre total del incidente.

## 2. Naturaleza de la evidencia (importante)

| Tipo | Alcance |
| --- | --- |
| **Verificado por el agente** | Variables de Vercel en los tres entornos, archivos de entorno locales, árbol de trabajo, guarda de build, árbol canónico `v2-integration/approved`, inventario de despliegues, bytes servidos por los activos públicos, visibilidad del repositorio y recuperabilidad de blobs en GitHub. |
| **Autoridad del propietario (atestación)** | Estado `REVOKED` en OpenAI, DeepSeek y Alibaba DashScope. |

El panel del proveedor es la única autoridad admisible para la revocación: el packet prohíbe usar una credencial antigua contra el proveedor y en este entorno no existe sesión de administración. Por tanto `independently_verified: false` **por diseño**, no por omisión. No se dedujo ningún id de clave ni hora de revocación: donde el propietario no los aportó, el campo queda `null` en vez de inventarse.

## 3. Comprobaciones ejecutadas en esta pasada

| # | Comprobación | Método | Resultado |
| --- | --- | --- | --- |
| 1 | `VITE_OPENAI_API_KEY` en Vercel | `vercel env ls` producción/preview/development, solo lectura | **AUSENTE** en los tres · PASS |
| 2 | `VITE_DEEPSEEK_API_KEY` en Vercel | ídem | **AUSENTE** en los tres · PASS |
| 3 | `VITE_QWEN_API_KEY` en Vercel | ídem | **AUSENTE** en los tres · PASS |
| 4 | Valores IA en `.env*` locales | 6 archivos, comparación por valor | **0** coincidencias con los SHA-256 objetivo · PASS |
| 5 | Árbol de trabajo | 2 216 archivos barridos | **0** literales de proveedor · PASS |
| 6 | Guarda de secretos de build | `npm run security:scan-secrets` | **PASS** (exit 0), cableada a `build` y `postbuild` · PASS |
| 7 | Árbol canónico | `v2-integration/approved` | **0** endpoints de proveedor, **0** variables `VITE_*` de IA · LIMPIO |
| 8 | Despliegues | `vercel list` | 3 despliegues, **0** nuevos desde el incidente · SIN CAMBIOS |
| 9 | Activos públicos | enumeración y escaneo de 72 assets JS | 3 apariciones, 2 valores únicos, **0** credencial nueva o de reemplazo |
| 10 | Source maps | petición a `.map` | **no expuestos** |
| 11 | Repositorio | GitHub API | **público**; blob Qwen **200**; blob colgante **404** |

Variables públicas preservadas y correctas: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_SUPABASE`, `VITE_FIREBASE_*`. Son claves públicas por diseño y no forman parte de este incidente.

## 4. Activos públicos: los bytes viejos siguen ahí, y eso es lo esperado

| Activo | HTTP | SHA-256 del activo | Literales | Estado |
| --- | --- | --- | --- | --- |
| `index-bc764c90.js` | 200 | `4504e615…` (sin cambios) | OpenAI byte 1 377 813; DeepSeek byte 1 385 389 | **REVOCADOS** |
| `AdminPage-4fc558c7.js` | 200 | `f5ca3350…` (sin cambios) | DeepSeek byte 590 922 | **REVOCADO** |
| Blob Qwen en GitHub | 200 | — | Historial del repo público | **REVOCADO** |
| Blob OpenAI colgante | 404 | — | Objeto Git no alcanzable | **CUARTO CANDIDATO** |

Ningún activo contiene un valor distinto de los tres ya identificados. Con `Cache-Control: immutable` y un año de vida, estos objetos seguirán sirviéndose; su retirada exige un despliegue limpio, que está fuera de este packet.

**Regla aplicada literalmente:** una vez revocada la credencial en el proveedor, esos bytes dejan de ser un secreto utilizable. La neutralización es la revocación, **no** la desaparición del byte.

## 5. Puerta de contención del packet

| Condición | Estado |
| --- | --- |
| OpenAI pública revocada | **PASS** (atestación del propietario) |
| DeepSeek revocada | **PASS** (una revocación cubre ambas apariciones) |
| Qwen/DashScope revocada | **PASS** |
| Variables IA ausentes en production/preview/development | **PASS** (verificado) |
| Valores IA ausentes en entorno local | **PASS** (verificado) |
| Guarda de secretos de build activa y en verde | **PASS** |
| Sin credencial de reemplazo expuesta | **PASS** |
| Sin credencial nueva en activos públicos | **PASS** |

Ocho de ocho. Por eso se emite la contención del incidente público.

## 6. Residual: cuarto candidato OpenAI

| Propiedad | Valor |
| --- | --- |
| SHA-256 | `7fc743a265fe0c71f0f3edb49fac1c46892ade1c5b0b3b2fef751c25e3a9542b` |
| Ubicación | blob `b786736775…`, `MIGRACION-OPENAI-2025-12-22.md`, commit `ce5999082e77853cebd07156d825f3d634a4900f` |
| Alcanzable desde algún ref o reflog | **no** |
| Público en GitHub | **no** (404) |
| Presente en árbol de trabajo o en algún `.env` | **no** |
| Distinto de la clave pública | **sí** |

No es una credencial pública, por lo que no condiciona la contención de la exposición pública; sí condiciona el cierre **total** del incidente. Se cierra comparando ese SHA-256 con el inventario del panel de OpenAI, sin compartir ni usar el valor.

## 7. Reconciliación con la pasada concurrente

Otra sesión escribió, ~17 minutos antes, `AI_INCIDENT_FINAL_STATUS.json` y `AI_POSTREVOCATION_VERIFICATION_REPORT.md` con una lectura **más estricta**: emitió `AI_CREDENTIAL_INCIDENT_PUBLIC_EXPOSURE_CONTAINED` y retuvo `AI_CREDENTIAL_INCIDENT_CONTAINED` hasta resolver el cuarto candidato.

No se sobrescribió ni se borró ese trabajo. Se conservó íntegro y se añadió el bloque `reconciliation_2026_10_22T2226Z` que documenta la diferencia y su fundamento:

- El gate de este packet está **explícitamente** acotado a credenciales **públicas** más configuración limpia; ambas condiciones se cumplen.
- El cuarto candidato no es público por ningún canal (ni GitHub, ni bundle, ni árbol, ni entorno, ni ref alcanzable).
- Por eso: **contención del incidente público = sí**; **cierre total del incidente = pendiente de la identidad del cuarto candidato**. Ambos archivos dicen ahora exactamente eso.

Diferencias de recuento entre ambas pasadas, sin contradicción material: 2 028 frente a 2 216 archivos barridos (distinto conjunto de exclusión) y 40 frente a 72 chunks enumerados (una pasada siguió los scripts del HTML, la otra enumeró todos los assets JS). Las dos encontraron **los mismos 3 literales, de los mismos 2 valores revocados, y ninguna credencial desconocida**.

## 8. Lo que no se hizo

- **0** llamadas a proveedores; **0** usos de credencial antigua, ni para «probar» si seguía viva.
- **0** credenciales de reemplazo creadas.
- **0** despliegues, **0** borrados de despliegue, **0** cambios de alias.
- **0** mutaciones en Supabase o Auth; no se creó `ai-moderate`.
- **0** commits, **0** pushes, sin reescritura de historia, sin `git gc`.
- R2_1 no se tocó. R2_2 no se inició.

## 9. Entregables

- `AI_POST_OWNER_REVOCATION_VERIFICATION.md` (este documento)
- `AI_INCIDENT_FINAL_STATUS.json` — estado consolidado, con el bloque de reconciliación
- `AI_CREDENTIAL_REVOCATION_RECEIPT.json` — fases 1, 2 y `phase_3_independent_verification`

Soporte previo preservado: `AI_POSTREVOCATION_VERIFICATION_REPORT.md`, `AI_POSTREVOCATION_PUBLIC_EXPOSURE_STATUS.json`, `AI_POSTREVOCATION_FUNCTIONAL_IMPACT.md`, `AI_VERCEL_ENV_CLEANUP_REPORT.md`, `CHACTIVO_V2_AI_CREDENTIAL_EXPOSURE_AUDIT.md`.

## 10. Siguiente paso autorizado (no iniciado)

`READY_FOR_AI_SERVER_ADAPTER_AND_CLEAN_DEPLOYMENT_DESIGN`: diseñar el adaptador servidor (Supabase Edge `ai-moderate` o equivalente) con secretos de servidor y desplegar un cliente sin credenciales. Diseño, no ejecución: no se ha empezado.

## 11. Estados

**Emitidos:** `AI_PUBLIC_CREDENTIALS_NEUTRALIZED`, `AI_CREDENTIAL_INCIDENT_CONTAINED`, `READY_FOR_AI_SERVER_ADAPTER_AND_CLEAN_DEPLOYMENT_DESIGN`, `OPENAI_LOCAL_CANDIDATE_IDENTITY_UNRESOLVED`.

**No emitidos:** `AI_SERVER_ADAPTER_READY`, `PRODUCTION_READY`, `R2_COMPLETE`, `PRIVATE_CHAT_READY`, `AI_KEYS_ROTATED_WITH_REPLACEMENTS` (no se creó ningún reemplazo).
