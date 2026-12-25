# CHACTIVO V2 — Modo de fallo de la moderación (revisión estática)

Owner: Daniel. Encargo `CHACTIVO_V2_AI_CREDENTIAL_EMERGENCY_CONTAINMENT`. Sin ejecución de navegador, sin llamadas a proveedor. Evidencia sanitizada en `moderation-review.json`.

## 1. Conclusión

**FAIL-OPEN CONFIRMADO. Severidad HIGH.** La banda ambigua de contenido se **permite en silencio** cuando la IA no está disponible, no responde o falla — tanto en el bundle desplegado como en el código actual del repositorio. La banda dura sigue bloqueando localmente, por lo que **no** se trata de moderación totalmente deshabilitada, pero sí de una degradación silenciosa en la franja de riesgo medio (menores, contacto externo, coerción, drogas, acoso).

## 2. Evidencia en el bundle público (`index-bc764c90.js`)

Secuencia observada (sanitizada, claves sustituidas por `[REDACTED]`):

```js
if (r.directBlock) { return escalar(... {safe:false, detectedBy:'rules'}) }
if (!r.needsAIReview) return {safe:true, detectedBy:'local'};

const l = await (async () => {
  let a = null;
  try { a = await dv('https://api.deepseek.com/v1/chat/completions', '[REDACTED]', 'deepseek-chat', e) } catch(t){}
  if (!a && qg) try { a = await dv('https://api.openai.com/v1/chat/completions', qg, 'gpt-4o-mini', e) } catch(t){}
  if (!a && Xg) try { a = await dv('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', Xg, 'qwen2.5-7b-instruct', e) } catch(t){}
  return a;
})();

return l
  ? (l.safe ? {safe:true, detectedBy:'ai'} : escalar(...))
  : {safe:true, detectedBy:'local'};      // ← fail-open: sin IA ⇒ permitido
} catch (i) { return {safe:true} }        // ← fail-open: excepción ⇒ permitido
```

Hechos verificados en el asset servido hoy:
- 3 llamadas directas a proveedor, cada una envuelta en `try{}catch{}` **vacío** (el error se descarta).
- Si las tres fallan, `a = null` y el mensaje se autoriza con `detectedBy:'local'` — **sin aviso al usuario, sin bloqueo, sin cola de revisión**.
- Cualquier excepción del flujo completo devuelve `{safe:true}`.
- `needsAIReview` sólo se activa con `puntaje ≥ 3` y al menos una señal de ruta `ai`; `directBlock` exige `puntaje ≥ 6` con ruta `block`.

## 3. Evidencia en el código actual del repositorio

`src/services/moderationAIService.js` (versión limpia, sin red):

- Línea 618–620: `if (!localRisk.needsAIReview) return { safe: true, detectedBy: 'local' };`
- Línea 622–630: señales ambiguas → `{ safe: true, detectedBy: 'local', reviewDeferred: true, reviewReason: ... }` — **permite el mensaje** y sólo marca una revisión diferida que **no se persiste en ningún backend**.
- Línea 631–634: `catch (err) { ... return { safe: true }; // Fail-open siempre }` — comentario explícito en el código.

Por tanto, la revocación de las claves **no introduce** un fallo nuevo: consolida el comportamiento ya existente en la banda ambigua (deja de haber IA que pudiera elevar la decisión). El riesgo es preexistente y documentado por diseño.

## 4. Matriz de comportamiento tras la revocación

| Banda | Disparador | Sin IA disponible | Severidad |
| --- | --- | --- | --- |
| Dura | `directBlock` (≥6 con ruta `block`) | **BLOQUEA** + escalación por strikes | correcto (fail-closed) |
| Ambigua | `needsAIReview` (≥3 con ruta `ai`) | **PERMITE** en silencio | **HIGH** |
| Sin señal | 0–2 puntos | Permite (esperado) | correcto |
| Error técnico/excepción | cualquier punto | **PERMITE** | **HIGH** |
| Spam duplicado/flood | servicio propio con Supabase | Sigue aplicando (independiente de IA) | correcto |

## 5. Diseño temporal mínimo (preparado, NO implementado)

El packet prohíbe implementar una arquitectura nueva salvo necesidad demostrada; aquí la necesidad existe pero **la implementación está bloqueada** porque no hay fuente desplegable verificable. Diseño mínimo, de menor superficie y reversible:

**Opción A — bloqueo conservador de la banda ambigua (3 líneas):**
- En el camino `needsAIReview`, devolver `{ safe: false, action: 'review_required', reason: 'Contenido en revisión', detectedBy: 'local' }`.
- Efecto: el envío se rechaza con mensaje neutro; no hay mute ni strike; no se envía contenido a terceros.
- Riesgo: falsos positivos en frases ambiguas legítimas; mitigable con texto claro al usuario.

**Opción B — permitir con registro persistente (mayor superficie):**
- Mantener el permiso pero persistir `reviewDeferred` en Supabase (`moderation_logs`/cola), con RLS y sin contenido íntegro.
- Requiere esquema + RLS + revisión posterior ⇒ **fuera del alcance de este packet**.

Recomendación: **Opción A** como contención temporal, aplicada junto al hotfix bloqueado y sustituida por el adaptador servidor (siguiente packet).

## 6. Verificación requerida cuando se implemente

1. `directBlock` sigue bloqueando (prueba con cadena que puntúe ≥6).
2. Banda ambigua: sin IA ⇒ **no** se envía; aparece mensaje neutro; no se crea strike.
3. Errores de red ⇒ mismo resultado (fail-closed en la banda ambigua).
4. Sin llamadas a proveedor en la consola de red.
5. Spam/flood intactos.
6. Guarda `verify-no-secrets` en PASS.
