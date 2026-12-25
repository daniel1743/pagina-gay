# CHACTIVO V2 — Verificación posterior a la revocación

Owner: Daniel. Encargo `CHACTIVO_V2_AI_CREDENTIAL_POSTREVOCATION_VERIFICATION`. Fase **SECURITY_P0**, modo **POSTREVOCATION_VERIFICATION_ONLY**. Fecha **22-10-2026, 22:09Z**. Sin llamadas a proveedores, sin uso de credenciales, sin despliegues, sin mutaciones.

## 1. Veredicto

**AI_PUBLIC_CREDENTIALS_NEUTRALIZED · AI_CREDENTIAL_INCIDENT_PUBLIC_EXPOSURE_CONTAINED · OPENAI_LOCAL_CANDIDATE_IDENTITY_UNRESOLVED · READY_FOR_AI_SERVER_ADAPTER_AND_CLEAN_DEPLOYMENT_DESIGN**

La exposición pública de credenciales IA queda **contenida**: las tres credenciales con presencia pública están revocadas por el owner y ya no existe ninguna referencia cliente viva a secretos de proveedor. No se emite `AI_CREDENTIAL_INCIDENT_CONTAINED` porque el cuarto candidato local (objeto Git colgante) no puede casarse con una clave del inventario del proveedor desde este entorno.

## 2. Naturaleza de la evidencia

| Tipo | Qué significa |
| --- | --- |
| **Verificado aquí** | Configuración local/Vercel, guarda de build, contenido de los 40 chunks públicos, alcance del árbol de trabajo (2.028 archivos), 565 revisiones Git, variables de entorno del sistema, objeto Git colgante y alcanzabilidad en GitHub. |
| **Reportado por el owner** | Estado de revocación en OpenAI, DeepSeek y Alibaba DashScope. El panel del proveedor es la autoridad; **no** se re-verificó usando credenciales (prohibido). |

## 3. Revocaciones (owner-reported)

| Proveedor | SHA-256 | Canal de exposición | Estado |
| --- | --- | --- | --- |
| OpenAI | `86157308…d70a2392` | `index-bc764c90.js` (byte 1.377.813) + `.env` (eliminado) | `OWNER_REVOKED` |
| DeepSeek | `4e6094ff…3bd1ba841` | **dos** bundles: `index-bc764c90.js` (byte 1.385.389) y `AdminPage-4fc558c7.js` (byte 590.922) + `.env` (eliminado) | `OWNER_REVOKED` |
| Qwen/DashScope | `cc5e7b6d…09f8605a` | Historial del repositorio público (`blob b3dd9538`, GitHub API **200** sin autenticar); nunca en el bundle | `OWNER_REVOKED` |

No se suministraron ids de clave ni horas de revocación; **no se inventaron** (`provider_key_id: null`).

## 4. Configuración (verificada hoy)

| Comprobación | Resultado |
| --- | --- |
| Vercel · production · variables IA | **ausentes** |
| Vercel · preview · variables IA | **ausentes** |
| Vercel · development · variables IA | **ausentes** |
| Vercel · preservadas | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_SUPABASE`, `VITE_FIREBASE_*` |
| `.env` local | solo marcas de retirada (líneas 61–63); **0** valores |
| `.env.local`, `.env.qa.local`, `functions/.env` | sin literales `sk-`, sin modificar |
| Guarda `verify-no-secrets` | **PASS** (cableada a `build` y `postbuild`) |
| Variable IA recreada | **ninguna** |

## 5. Activos públicos (escaneo read-only de 40 chunks)

| Activo | Estado | Literales presentes | Interpretación |
| --- | --- | --- | --- |
| `index-bc764c90.js` (`4504e615…`) | 200 | OpenAI `86157308…`, DeepSeek `4e6094ff…` | datos residuales en JS inmutable; credenciales revocadas |
| `AdminPage-4fc558c7.js` | 200 | DeepSeek `4e6094ff…` | **hallazgo nuevo de esta fase** (chunk diferido no cubierto antes); misma credencial, misma revocación |
| Otros 38 chunks | 200 | ninguno | sin secretos de proveedor |
| Secretos nuevos/de reemplazo | — | **0** | no se creó ni se expuso ninguna credencial nueva |
| Source maps | 404 | — | no expuestos |

Corrección de alcance respecto del informe anterior: el escaneo previo siguió solo los scripts del HTML de entrada; aquí se enumeraron y escanearon los chunks referenciados por el bundle (40), localizando el segundo asset con DeepSeek.

## 6. Cuarto candidato OpenAI — `IDENTITY_UNRESOLVED`

Identificado y verificado localmente (no aparece en búsquedas por refs porque **no es alcanzable**):

| Propiedad | Valor |
| --- | --- |
| SHA-256 del valor | `7fc743a265fe0c71f0f3edb49fac1c46892ade1c5b0b3b2fef751c25e3a9542b` |
| Longitud / forma | 164 caracteres, prefijo tipo OpenAI |
| Blob | `b786736775ae7066df52e2c46939fb5cf9a8c1cf` (11.267 bytes) |
| Fichero y commit | `MIGRACION-OPENAI-2025-12-22.md` en commit **no alcanzable** `ce5999082e77853cebd07156d825f3d634a4900f` (2025-12-22) |
| Alcanzable desde refs | **no** (`branch -a --contains` → NONE; `rev-list --all` no lo contiene) |
| Público en GitHub | **no** (API de blob → **404**) |
| Presente en árbol de trabajo / entorno | **no** |
| Distinto de la clave pública | **sí** (`86157308…` ≠ `7fc743a2…`) |

**Por qué no se cierra:** es una credencial distinta que no está en ningún ref ni en el sitio público, y no existe inventario de claves del proveedor accesible desde aquí. El owner la reportó como “revocada **o** identidad sin resolver”.

**Cómo se cierra en un paso:** comparar `7fc743a2…` con el listado de claves del panel de OpenAI. Si coincide → `REVOKED` y el estado pasa a `AI_CREDENTIAL_INCIDENT_CONTAINED`. No hace falta compartir ningún valor.

## 7. Barrido independiente (soporte del cierre)

| Superficie | Cobertura | Literales de proveedor |
| --- | --- | --- |
| Árbol de trabajo | 2.028 archivos, 0 omitidos por tamaño | **0** |
| Historia Git | 565 revisiones (objetos alcanzables, todas las rutas) | **1** (Qwen, revocado) |
| Entorno del sistema (User/Machine) | 7 nombres × 2 ámbitos | **1** candidato: `DEEPSEEK_API_KEY` distinto (`a0cdad79…`), no es OpenAI, no usado |
| Objetos colgantes | blob `b7867367…` revisado | **1** (el cuarto candidato) |

## 8. Riesgo residual (no bloquea el cierre de la exposición pública)

1. Los bundles antiguos seguirán descargables; su contenido sólo es inocuo mientras la revocación se mantenga.
2. La producción sigue sin fuente desplegable demostrable: **sin hotfix**, el navegador continúa intentando autenticación directa (ahora con credenciales muertas).
3. La banda ambigua de moderación sigue en **FAIL_OPEN** (hallazgo preservado, no corregido aquí).
4. El objeto Git colgante con la credencial no resuelta permanece en `.git` local (no público). No se ejecutó `git gc` ni poda: fuera de alcance.
5. La historia del repositorio público conserva el literal Qwen revocado; la rotación es la contención, no la reescritura.

## 9. Estados

**Emitidos:** `AI_PUBLIC_CREDENTIALS_NEUTRALIZED`, `AI_CREDENTIAL_INCIDENT_PUBLIC_EXPOSURE_CONTAINED`, `OPENAI_LOCAL_CANDIDATE_IDENTITY_UNRESOLVED`, `READY_FOR_AI_SERVER_ADAPTER_AND_CLEAN_DEPLOYMENT_DESIGN`.

**No emitidos:** `AI_CREDENTIAL_INCIDENT_CONTAINED`, `AI_SERVER_ADAPTER_READY`, `PRODUCTION_READY`, `R2_COMPLETE`, `PRIVATE_CHAT_READY`.

## 10. Entregables y evidencia

- [`AI_CREDENTIAL_REVOCATION_RECEIPT.json`](AI_CREDENTIAL_REVOCATION_RECEIPT.json) — fase 1 preservada + `phase_2_postrevocation_verification`.
- [`AI_INCIDENT_FINAL_STATUS.json`](AI_INCIDENT_FINAL_STATUS.json) — estado consolidado y riesgo residual.
- Este informe.

Evidencia privada: `%TEMP%\chactivo-v2-ai-credential-review-20261022\` — `worktree-candidate-scan.json` (2.028 archivos / 0 literales), `history-grep-all.txt` (565 revisiones), `public-chunks-and-github.json` (40 chunks + alcanzabilidad GitHub), `public-exposure.json`, `env-sanitize-applied.json`, `moderation-review.json`, `evidence-manifest.json`. Ningún valor de credencial fue impreso, almacenado ni transmitido.
