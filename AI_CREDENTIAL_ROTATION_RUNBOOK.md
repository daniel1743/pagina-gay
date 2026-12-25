# CHACTIVO V2 — Runbook de rotación de credenciales IA

Owner: Daniel. Derivado de `CHACTIVO_V2_DEPLOYED_AI_CREDENTIAL_CONTAINMENT_REVIEW`. **Estado: ROTATION_REQUIRED. Este runbook no se ejecutó.** Requiere autorización explícita separada y acceso de propietario a cada panel de proveedor.

## 0. Reglas no negociables

1. **No validar una clave expuesta usándola.** Prohibido: `chat/completions`, `models`, saldos, facturación o cualquier endpoint de proveedor con el valor antiguo. La validez permanece `UNKNOWN_NOT_TESTED`.
2. **No imprimir ni pegar el valor** en terminal, tickets, chat, capturas, commits, informes o gestores de tareas. Identificador único permitido: **SHA-256**.
3. La rotación es **obligatoria** aunque el valor estuviera ya revocado: el material estuvo público en un asset descargable.
4. Toda clave nueva nace **solo en el servidor** (Supabase secrets o Firebase secrets). Nunca con prefijo `VITE_`, nunca en `dist/`, nunca en el repositorio.

## 1. Identificadores de trabajo (usar solo estos)

| Objetivo | SHA-256 del valor actual | Longitud |
| --- | --- | --- |
| OpenAI (revocar) | `8615730898c04a90aa7dfb01ba345636a01c78bb14721fa8e1662c72d70a2392` | 164 |
| DeepSeek (revocar) | `4e6094ff85dc8f858358164c39354ce7c04d669d9083418b1e4dc5e3bd1ba841` | 35 |
| Qwen/DashScope (revocar; exposición en historial Git de un repositorio **público**) | `cc5e7b6dd588e68ea48634644da5bf82e4b4ceea847c7eafcc40f04f09f8605a` | 35 |
| OpenAI, segunda clave distinta (verificar y revocar; objeto Git local no alcanzable) | `7fc743a265fe0c71f0f3edb49fac1c46892ade1c5b0b3b2fef751c25e3a9542b` | 164 |

La segunda clave OpenAI aparece en `MIGRACION-OPENAI-2025-12-22.md` dentro del commit no alcanzable `ce599908` (blob `b786736775…`). **No** es el mismo valor que la clave desplegada. Hoy no es pública (404 en la API de GitHub), pero permanece en el almacén local de objetos; hay que comprobar en el panel si sigue activa y revocarla. Su origen es anterior (2025-12-22) y el fichero, en sus versiones alcanzables, ya está saneado.

La clave DeepSeek aparece en **dos** assets públicos independientes (`index-bc764c90.js` y `AdminPage-4fc558c7.js`); es el mismo valor (mismo SHA-256), por lo que una sola revocación la cubre.

Para confirmar que la clave que se revoca es la correcta, comparar el SHA-256 calculado localmente del valor en el panel del proveedor (o del `.env` antes de borrarlo) contra la tabla. **No** transcribir el valor.

## 2. Orden recomendado (Variante A — continuidad de servicio)

| # | Paso | Responsable | Evidencia |
| --- | --- | --- | --- |
| 1 | Confirmar en el panel del proveedor el nombre/proyecto de la clave expuesta (por fecha de creación y últimos 4 caracteres que muestra el propio panel, nunca en nuestros registros) | Daniel | captura del panel sin el valor completo |
| 2 | Crear **clave de reemplazo** en el mismo proyecto/organización, con límites de gasto y de tasa | Daniel | nombre del secreto, fecha |
| 3 | Guardar la nueva clave únicamente como secreto servidor: `supabase secrets set OPENAI_API_KEY=... DEEPSEEK_API_KEY=...` (o `firebase functions:secrets:set`) | Daniel | listado de secretos por **nombre** |
| 4 | Desplegar el adaptador servidor (`ai-moderate`) y verificar 401 sin JWT / 200 con usuario QA | Daniel | códigos HTTP |
| 5 | Aplicar el patch cliente y eliminar `VITE_*` de IA del entorno de build y de Vercel en los tres entornos (`vercel env rm … production/preview/development --yes`) | Daniel | `vercel env ls` sin variables IA |
| 6 | Desplegar la nueva build y verificar **todos** los chunks (hash distinto, 0 patrones `sk-`); retirar el despliegue antiguo `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z` y reasignar alias | Daniel | sha256 de los nuevos assets; 404 en los assets antiguos |
| 7 | **Revocar** la clave antigua en el panel | Daniel | estado `revoked` + hash registrado |
| 8 | Repetir 7 para el segundo proveedor, Qwen y la segunda clave OpenAI | Daniel | estados |
| 9 | Verificar el flujo de moderación de extremo a extremo por el camino servidor | Daniel | resultado funcional |
| 10 | Archivar evidencia (solo hashes, nombres y fechas) | Daniel | `AI_ROTATION_RECEIPT.json` |

**Tradeoff documentado (Variante B — contención inmediata):** si el riesgo de abuso se considera alto (clave pública durante ~8 semanas, sin control de gasto conocido), invertir el orden: **revocar primero** (paso 7 al inicio), aceptando una ventana de indisponibilidad de la moderación IA hasta completar 2–6. No se elige en silencio: la decisión debe quedar registrada con hora y motivo.

Recomendación técnica: dado que la exposición es pública y prolongada, la **Variante B** reduce el riesgo de facturación ajena a costa de degradación temporal (la app puede seguir usando las reglas locales ya presentes en `moderationAIService.js`).

## 3. Pasos por proveedor

### 3.1 OpenAI

1. Panel → *API keys* del proyecto afectado; localizar la clave por el hash de la tabla.
2. Crear reemplazo con alcance *project-scoped* mínimo; fijar *usage limits* y alertas de gasto.
3. Configurar solo en el servidor.
4. Revocar la clave antigua (`Revoke`) y confirmar que desaparece de la lista.
5. Revisar en el panel el uso histórico por clave (tokens, fechas, modelos) para detectar abuso; no se descarga ni procesa contenido de peticiones ajenas.

### 3.2 DeepSeek

1. Panel → *API keys*; localizar por hash.
2. Crear reemplazo y fijar límites de gasto/recarga.
3. Configurar en el servidor.
4. Revocar la anterior y confirmar el estado.
5. Revisar consumo histórico en el panel.

### 3.3 Qwen / DashScope (adyacente)

1. Consola de Alibaba Cloud Model Studio → *API-KEY*.
2. Revocar la clave con hash `cc5e7b6d…`. El literal está en el historial de un repositorio **público** (`https://github.com/daniel1743/pagina-gay`, blob `b3dd9538…`), por lo que debe tratarse como comprometida aunque no llegara a ningún build.
3. Crear reemplazo solo si se mantiene el modelo como respaldo; en caso contrario no crear ninguna y eliminar la rama de código. **No reescribir la historia Git** (no autorizado; además rompería la sincronización con Lovable).

## 4. Verificación posterior (sin usar la clave antigua)

| Comprobación | Criterio |
| --- | --- |
| Panel del proveedor | clave antigua en estado revocado/inactivo |
| Asset público nuevo | `sha256` distinto de `4504e615…` (entry) y `f5ca3350…` (AdminPage); **0** coincidencias de patrones `sk-` en los 72 assets enumerados |
| Assets antiguos | `/assets/index-bc764c90.js` y `/assets/AdminPage-4fc558c7.js` ya no responden 200 desde ningún alias |
| Hash de la clave antigua en el nuevo bundle | 0 apariciones de `86157308…` y `4e6094ff…` |
| Despliegue antiguo | `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z` eliminado; alias `chactivo.com`/`www.chactivo.com` apuntan al nuevo |
| Camino servidor | 200 con usuario QA; 401 sin JWT; 429 al exceder límite |
| Variables de entorno | ninguna `VITE_*` de IA en Vercel (3 entornos) ni en `.env*` |
| Logs | sin claves ni contenido de usuario |
| Repositorio | sin literales nuevos (`sk-` = 0); el literal histórico de Qwen permanece pero su clave está revocada |

No se valida la clave antigua contra el proveedor en ningún momento.

## 5. Rollback y contingencias

- Si el adaptador servidor falla tras revocar: el cliente degrada a reglas locales (sin red). No reintroducir claves en el navegador bajo ninguna circunstancia.
- Si se detecta facturación anómala: escalar al propietario, mantener la clave cerrada, revisar límites y conservar evidencia del panel (sin valores).
- Si aparece un asset antiguo adicional sirviendo la clave: registrar URL y hash y tratarlo como el mismo incidente (la rotación ya lo cubre).

## 6. Cierre

El cierre exige: **cuatro** claves antiguas revocadas (OpenAI desplegada, DeepSeek, Qwen y la segunda OpenAI del objeto colgante), nuevas activas solo en servidor, asset público limpio verificado por hash y recibo de rotación archivado (fechas, nombres de secreto, hashes antiguos, resultado de las comprobaciones). Sin esos elementos no puede emitirse `AI_KEYS_ROTATED`.

### 6.1 Limpieza opcional del objeto colgante

Tras revocar la segunda clave OpenAI, los objetos no alcanzables pueden eliminarse localmente (`git reflog expire --expire=now --all && git gc --prune=now`), pero **eso no es contención** y no debe ejecutarse en esta fase: la clave ya habrá sido revocada, y reescribir/limpiar el repositorio no afecta a copias remotas. No se autoriza en esta tarea.
