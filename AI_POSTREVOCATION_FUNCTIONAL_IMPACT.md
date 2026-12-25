# CHACTIVO V2 — Impacto funcional tras la revocación

Owner: Daniel. Encargo `CHACTIVO_V2_AI_CREDENTIAL_EMERGENCY_REVOCATION`. Fecha **2026-10-22**.

> **Naturaleza del análisis: ESTÁTICO.** No se observó el comportamiento en vivo porque la revocación en proveedor quedó bloqueada (ver receipt). Además, provocar el camino de fallo en el navegador implicaría que el cliente desplegado **envíe la credencial expuesta** al proveedor, lo que el packet prohíbe expresamente. Por tanto, el impacto se deduce del código exacto que produjo el bundle.

## 1. Superficies que dependían de IA en el navegador

El bundle público contiene **dos** rutas independientes:

| Superficie | Asset | Función | Proveedor |
| --- | --- | --- | --- |
| Moderación de mensajes ambiguos | `index-bc764c90.js` | `runAIModeration` (cadena DeepSeek → OpenAI → Qwen muerto) | DeepSeek / OpenAI |
| Asistente de administración | `AdminPage-4fc558c7.js` | `generateChactivoAssistantInsight` | DeepSeek |

No hay una tercera ruta en el bundle: los recuentos de endpoints son 3 en total (DeepSeek ×2 módulos, OpenAI ×1, DashScope ×1 muerto).

## 2. Moderación — **FAIL_OPEN_SECURITY_RISK**

Código de referencia: `src/services/moderationAIService.js` en `66256f3b^` (revisión que corresponde al artefacto desplegado).

1. Primero corren las **reglas locales**. Si hay bloqueo directo, se aplica sin red.
2. Si el mensaje no necesita revisión IA (`!localRisk.needsAIReview`), se permite sin llamar a nadie.
3. Si es ambiguo y riesgoso, se llama a `runAIModeration`. Cada proveedor está envuelto en `try/catch`; un 401/403 solo produce `console.warn('[MOD-AI] … falló')` y se pasa al siguiente.
4. Si **todos** fallan, `runAIModeration` devuelve `null` y el flujo hace:

   ```js
   // Si todas las APIs fallan → permitir (fail-open, NUNCA castigar por error técnico)
   if (!aiResult) {
     console.log('[MOD-AI] Todas las APIs fallaron, mensaje permitido (fail-open)');
     return { safe: true, detectedBy: 'local' };
   }
   ```

**Consecuencias tras revocar:**

- El chat y el envío de mensajes **siguen funcionando**. No hay error visible para el usuario.
- La moderación por reglas locales sigue activa.
- Los mensajes **ambiguos** que antes se escalaban a IA pasan a permitirse sin revisión. Es una reducción de cobertura, no una caída del servicio.
- Un actor podría aprovechar la ambigüedad para evitar la revisión. Por eso la clasificación es **`FAIL_OPEN_SECURITY_RISK`**, no «degradado pero seguro».

## 3. Asistente de administración — **FEATURE_UNAVAILABLE** (remoto) con resumen local intacto

Código de referencia: `src/services/chactivoAssistantService.js` y `src/components/admin/AdminAIInsightsPanel.jsx` en `66256f3b^`.

- `generateChactivoAssistantInsight` lanza excepción si `!response.ok` (`DeepSeek respondio 401`), y el `catch` vuelve a lanzar.
- El panel captura el error y muestra un toast: «No se pudo consultar a Chactivo Assistant».
- El **resumen local** (`buildLocalChactivoAssistantInsight`) no usa red: se calcula con el historial de la sala y sigue disponible. `isChactivoAssistantAvailable()` devuelve `false` cuando no hay clave, y el panel ya contempla ese caso con el mensaje «DeepSeek no esta activo».

**Consecuencias tras revocar:** la consulta remota del asistente deja de funcionar (401), con aviso al administrador; el análisis local y el resto del panel siguen operativos. Clasificación: **`FEATURE_UNAVAILABLE`** para la función remota.

## 4. Lo que NO se rompe

- Publicar mensajes en salas y chatear.
- Las reglas locales de moderación (bloqueos directos por señales ya detectadas).
- Autenticación, perfiles, Firebase y Supabase (usan claves públicas por diseño).
- El resumen local del panel de administración.
- Cualquier proceso servidor: **no existe** hoy un adaptador IA servidor ni secretos `OPENAI_API_KEY`/`DEEPSEEK_API_KEY`/`QWEN_API_KEY` en Supabase.

## 5. Clasificación solicitada

| Criterio | Resultado |
| --- | --- |
| ¿La moderación falla abierta? | **SÍ** — fail-open explícito en el código |
| ¿La moderación falla cerrada? | NO |
| ¿El usuario recibe error al publicar? | NO |
| ¿El asistente se rompe? | SÍ la parte remota; el resumen local sigue |
| ¿Publicar/chatear continúa? | SÍ |
| Funciones legacy que dependían de IA en navegador | Moderación de ambiguos y análisis remoto del asistente admin |
| **Clasificación global** | **`FAIL_OPEN_SECURITY_RISK`** (moderación) + **`FEATURE_UNAVAILABLE`** (asistente remoto) |

No se repara nada en este packet, conforme a la instrucción.

## 6. Verificación pendiente (cuando el propietario revoque)

No debe hacerse desde el navegador con el bundle actual: enviaría la credencial expuesta al proveedor. La verificación admisible es:

1. Confirmar en el panel del proveedor el estado `revoked/inactive` de cada clave (metadatos, sin valores).
2. Revisar los logs de error del cliente/proveedor sin extraer credenciales (solo códigos 401/403 agregados), si la plataforma los expone sin costo.
3. Si se desea una prueba funcional, hacerla **después** de desplegar un cliente sin credenciales (fuera de este packet).
