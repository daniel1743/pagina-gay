# CHACTIVO V2 — Informe de fuente limpia y reproducible

Owner: Daniel. Fase **SECURITY_P0_REMEDIATION**. **No se desplegó nada.** Este informe define *una* fuente desplegable exacta y su delta.

## 1. Decisión

**Candidato único:** `base commit 4634076a` + **parche acotado del límite IA** (9 archivos).

- `4634076a` = «ignore firebase admin credential», rama `integrar-cambios`.
- Verificado: `git diff 4634076a c6cbad65 -- src` → **vacío**; el árbol `src` del commit base es idéntico al de `origin/main`.
- El parche se construyó **desde un árbol limpio** (`git archive`), no copiando el directorio de trabajo.

## 2. Fuentes evaluadas y descartadas

| Fuente | Estado | Motivo |
| --- | --- | --- |
| Directorio de trabajo actual | 399 entradas sin commitear | Contiene cambios no relacionados (UI, migraciones, preflight); no es reproducible ni revisable como delta. |
| `HEAD` (= `4634076a`) | Limpio de IA | **Elegido como base**, no como entrega final: no incluye el parche. |
| `origin/main` (`c6cbad65`) | Limpio de IA, `src` idéntico | Equivalente al base; se elige el commit local por trazabilidad del árbol ya revisado. |
| `main` local (`a7f1c9e0`) | **IA cliente legacy** en 6 módulos | Prohibido explícitamente por el packet; no se usa. |
| Producción actual (`dpl_Bco8w…`) | Prebuilt subido por CLI, `gitHash unknown` | Sin identidad de fuente; no diffeable ni reproducible. |
| `v2-integration/approved/` (V2) | App distinta, contrato 2.0.0-design.2 | No se usa como reemplazo de producción en este packet. |

## 3. Composición del candidato

Base: `4634076a`. Parche (añadido o sustituido, nada más):

| Archivo | Tipo | Función |
| --- | --- | --- |
| `supabase/functions/ai-moderate/core.ts` | nuevo | Núcleo puro: validación, límites, proveedores, degradación |
| `supabase/functions/ai-moderate/index.ts` | nuevo | Entrada Deno: CORS, auth, secretos de entorno |
| `supabase/functions/ai-moderate/rate_limit.sql` | nuevo (DRAFT) | Limitador estricto opcional; **no aplicado** |
| `supabase/functions/ai-moderate/README.md` | nuevo | Contrato y despliegue |
| `src/services/moderationAIService.js` | sustituido | Banda dura local intacta; banda ambigua → endpoint; fail-open eliminado |
| `src/config/supabase.js` | parche mínimo | Helpers de URL/anon key/access token |
| `src/pages/ChatPage.jsx` | parche mínimo | Aviso `retry_later` sin strike |
| `scripts/verify-no-secrets.mjs` | nuevo | Guarda de build/CI ampliada |
| `package.json` | parche mínimo | Guarda en `build`/`postbuild` + script dedicado |
| `tests/ai-server-adapter.local.test.js` | nuevo | 15 pruebas locales con proveedores simulados |

## 4. Entorno de build

Se generó un `.env` **solo con variables públicas** (`VITE_*`, sin IA, sin `service_role`): Firebase web, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, flags de backend y `VITE_APP_URL`. Ninguna variable de proveedor.

## 5. Comando reproducible

```
git archive --format=zip 4634076a -o candidate.zip && expandir
# aplicar el parche de la sección 3
npm ci
npm run build          # guarda prebuild → vite build → postbuild (SEO + guarda)
node scripts/verify-no-secrets.mjs dist
```

Nota de reproducibilidad: al construir desde un archivo sin `.git`, `public/version.json` queda con `gitHash: "unknown"`. En CI (checkout real) se emitirá el hash del commit. Los `node_modules` del candidato se enlazaron al árbol local para esta preflight; en CI se usa `npm ci` con `package-lock.json` (incluido en la base).

## 6. Delta funcional frente a producción actual

No es calculable con rigor: el artefacto en producción es un **prebuilt sin metadatos Git** (creado 2026-08-28, build 0 ms). Lo único demostrable es:

- Producción sirve el código **anterior** a la limpieza de IA (contiene la cadena DeepSeek/OpenAI/Qwen).
- El candidato parte de un árbol **posterior** a esa limpieza (`66256f3b`, 2026-08-27) y añade el límite servidor.

Delta medible contra la rama legacy `a7f1c9e0` (la más parecida a producción): **203 archivos, +34.431 / −12.689** en `src`.

## 7. Riesgo de regresión

| Riesgo | Severidad | Detalle / mitigación |
| --- | --- | --- |
| Cambios locales no incluidos | **Alta** | El candidato **no** incluye las 399 modificaciones del directorio de trabajo (UI, admin, migraciones). Debe decidirse si producción se actualiza sin ellas (recomendado para este incidente) o se prepara un segundo candidato con ese trabajo ya revisado. |
| Banda ambigua fail-closed sin sesión Supabase | **Alta** | Si producción sigue con identidad Firebase sin puente, la banda ambigua retirará mensajes con aviso de reintento. Requiere habilitar sesión Supabase o aceptar la degradación. |
| Cambio de UX post-envío | Media | Un mensaje ambiguo puede desaparecer con aviso; antes desaparecía en silencio al fallar la IA (o quedaba). |
| Latencia | Media | Hasta 6 s de espera antes de retirar; ocurre después del envío, no bloquea la escritura. |
| Proveedor real distinto al simulado | Media | Los modelos pueden responder fuera de esquema; se normaliza a `other`/`malformed` y se degrada. Requiere prueba en preview. |
| Regresión UI por base antigua | Media | `4634076a` es anterior a los cambios locales de UI; se mitigó no copiando el árbol sucio, pero conviene una revisión visual en preview. |
| Build no determinista por versión | Baja | `public/version.json` cambia por timestamp; el manifiesto de assets se registra por hash. |

## 8. Criterio de aceptación del candidato

1. Build reproducible sin errores y guarda en PASS (pre y post).
2. Ningún chunk emitido contiene claves, endpoints de proveedor, `Bearer` a proveedor ni JWT `service_role`.
3. `index.html` referencia el bundle nuevo.
4. Manifiesto de assets con SHA-256 por archivo (ver `AI_BUILD_SECURITY_GATE_RESULTS.json`).
