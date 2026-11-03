# CHACTIVO V2 — AGENTE 3
## ASSISTANT OWNER DECISION REGISTER (R1)

**Estado:** registro de decisiones **pendientes**. Este documento no decide nada.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Actualizado:** `DEC-INFRA-01 = RESOLVED_VERCEL` (ya no es una decisión abierta; lo pendiente es la tarea `VERCEL_BUILD_MIGRATION_NOT_APPLIED`). Las 28 restantes se consolidan en **9 decisiones reales** en `ASSISTANT_DECISION_MINIMUM_SET_R1.md` — este documento se conserva como **detalle**, no como lista de trabajo.
**Consolida:** `ASSISTANT_G4_ENDPOINT_ARCHITECTURE_DECISION_R1.md` (D-1…D-12), `ASSISTANT_OBSERVABILITY_PRIVACY_SPEC_R1.md` (R-1…R-6, O-1), `ASSISTANT_SECURITY_THREAT_MODEL_R1.md`, `ASSISTANT_SERVER_CONFORMANCE_SPEC_R1.md` (C-1, C-2), `ASSISTANT_PROVIDER_ADAPTER_NEUTRAL_SPEC_R1.md`.

Las recomendaciones técnicas se marcan como tales: son de ingeniería, no de producto, y no sustituyen la decisión del owner.

---

# 1 · Resumen ejecutivo

**28 decisiones abiertas · 1 resuelta.** No todas bloquean lo mismo:

| Nivel | Qué impide | Decisiones |
|---|---|---|
| **A · Escribir el endpoint** | **CERRADO** — G4 implementado con `DEC-INFRA-01 = RESOLVED_VERCEL` | — |
| **B · Bloquea activar el endpoint** | Encender el asistente | `DEC-INFRA-03`, `DEC-INFRA-05`, `DEC-RATE-01…06`, `DEC-TURN-01…02`, `DEC-CONTRACT-01`, `DEC-CONTRACT-04` |
| **C · Bloquea tráfico real en producción** | Go-live | `DEC-PRIV-01…06`, `DEC-INFRA-04` |
| **D · Bloquea conectar IA (G5)** | Fase siguiente | `DEC-PROVIDER-01…05`, `DEC-INFRA-02`, `DEC-CONTRACT-02`, `DEC-CONTRACT-03` |
| **E · No bloquea nada** | — | `DEC-TURN-03` |

**Conclusión operativa:** el endpoint está escrito y apagado (`ASSISTANT_G4_SERVER_ENDPOINT_SCAFFOLD_PASS`). Con el bloque B se puede encender sin proveedor (sólo KB). El proveedor es una fase posterior y no bloquea nada de lo anterior.

---

# 2 · INFRASTRUCTURE

### DEC-INFRA-01 · ¿Dónde se ejecuta V2 en producción? — **`RESOLVED_VERCEL`**
- **Decidido por el owner (2026-10-27):** `DEC-INFRA-01 = VERCEL_SERVER_RUNTIME`. Destino canónico: **Vercel**. V2 **no** es un sitio estático; el asistente vive server-side en el stack V2/Nitro con preset `vercel`.
- **Consecuencia:** la evidencia de `cloudflare_module` / `wrangler.json` se clasifica como `DEPLOYMENT_CONFIGURATION_DIVERGENCE`, no como cambio de destino (`V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md`).
- **Lo que queda pendiente NO es una decisión:** es la **tarea** `VERCEL_BUILD_MIGRATION_NOT_APPLIED` — `vite.config.ts` aún no fija `nitro: { preset: 'vercel' }`.
- **No vuelve a contarse como abierta.**

### DEC-INFRA-02 · ¿Dónde viven los secretos del proveedor?
- **Opciones:** (a) *bindings* del host; (b) almacén de secretos del proveedor de despliegue; (c) vault externo.
- **Recomendación técnica:** el mecanismo nativo de la plataforma elegida en DEC-INFRA-01; nada en `VITE_*`.
- **Riesgo:** un secreto en el bundle cliente es irrecuperable sin rotación.
- **Bloquea:** G5. **Posponible:** sí, hasta G5.

### DEC-INFRA-03 · ¿Dónde viven los contadores de turno y de tasa?
- **Opciones:** (a) KV del host; (b) Durable Objects / almacén transaccional; (c) Postgres (Supabase); (d) en memoria.
- **Recomendación técnica:** (a) o (b). (d) **no es válido** en serverless: da falsa protección.
- **Riesgo:** sin store, los límites no existen; con (d), existen sólo en apariencia.
- **Bloquea:** activación (límites). **Posponible:** sí, si el endpoint arranca apagado.

### DEC-INFRA-04 · ¿Habrá un entorno de QA con endpoint?
- **Opciones:** (a) QA con endpoint apagado (sólo se prueba el estado cerrado); (b) QA con endpoint propio y proveedor simulado; (c) QA contra producción en modo lectura.
- **Recomendación técnica:** (a) ahora; (b) cuando exista G5.
- **Riesgo:** (c) contamina producción y hace que QA mida otra cosa.
- **Bloquea:** go-live con confianza. **Posponible:** sí.

### DEC-INFRA-05 · Interruptor de apagado
- **Opciones:** (a) flag de capacidad en configuración del servidor (sin redeploy); (b) variable de entorno que exige redeploy; (c) sólo retirar la ruta.
- **Recomendación técnica:** (a), con un valor por defecto apagado.
- **Riesgo:** sin interruptor, apagar el asistente cuesta un despliegue completo.
- **Bloquea:** activación. **Posponible:** no (debe existir antes de encender).

---

# 3 · RATE LIMIT

### DEC-RATE-01 · ¿Cuál es el sujeto del límite?
- **Opciones:** (a) IP; (b) sesión anónima firmada por el servidor; (c) cuenta; (d) sesión + IP como señal secundaria.
- **Recomendación técnica:** (d). Sólo IP castiga a quien comparte red (T-16); sólo cuenta excluye al visitante del landing, que es el público del asistente.
- **Riesgo:** (a) bloquea oficinas y móviles; (b) exige cookie y su propio consentimiento.
- **Bloquea:** activación. **Posponible:** no, si se quiere limitar.

### DEC-RATE-02 · Ventana
- **Opciones:** por minuto / por hora / por día.
- **Recomendación técnica:** ninguna cifra; depende del uso esperado, que no está medido.
- **Riesgo:** ventana corta ⇒ falsos positivos en ráfagas legítimas; ventana larga ⇒ abuso sostenido.
- **Bloquea:** activación. **Posponible:** no.

### DEC-RATE-03 · Cupo por ventana
- **Opciones:** valores a definir por el owner.
- **Recomendación técnica:** ninguna cifra. Sin datos de uso, cualquier número es una suposición.
- **Riesgo:** cupo bajo ⇒ el asistente parece roto; alto ⇒ no protege el coste.
- **Bloquea:** activación. **Posponible:** no.

### DEC-RATE-04 · Comportamiento al alcanzar el límite
- **Opciones:** (a) `turn_limit` con CTA; (b) estado `rate_limited` con `retryAfterSeconds` (gap C-1); (c) degradar a respuesta de KB; (d) silencio.
- **Recomendación técnica:** (b) para el límite de tasa, (a) para el de turnos; son motivos distintos y confundirlos miente al usuario. Requiere `DEC-CONTRACT-01`.
- **Riesgo:** (c) y (d) ocultan el motivo; el usuario cree que el asistente falla.
- **Bloquea:** activación. **Posponible:** no.

### DEC-RATE-05 · ¿Puede el usuario reiniciar su cupo?
- **Opciones:** (a) no; (b) reset visual únicamente (estado actual del contrato); (c) un reset concedido por el servidor por ventana.
- **Recomendación técnica:** (b). Es lo que el contrato ya declara (`ASSISTANT_RESET_SCOPE = 'visual_only'`).
- **Riesgo:** (c) convierte el reset en un botón para evadir el límite.
- **Bloquea:** activación. **Posponible:** no.

### DEC-RATE-06 · Visitantes no autenticados
- **Opciones:** (a) no pueden preguntar; (b) pueden, con cupo más estricto y sin historial; (c) pueden sin restricción.
- **Recomendación técnica:** (b): el asistente vive en el landing, cuyo público es anónimo.
- **Riesgo:** (a) contradice el propósito del asistente; (c) expone el coste.
- **Bloquea:** activación. **Posponible:** no.

---

# 4 · SESSION / TURNS

### DEC-TURN-01 · ¿Cuántos turnos gratuitos y en qué unidad?
- **Opciones:** cifra por conversación / por ventana temporal / por sujeto al día.
- **Recomendación técnica:** por ventana temporal (sobrevive al reset visual). Cifra: no se propone.
- **Riesgo:** por conversación ⇒ el reset la reinicia (T-07).
- **Bloquea:** activación. **Posponible:** no.

### DEC-TURN-02 · Alcance del cupo
- **Opciones:** (a) por sujeto; (b) por `conversationId`; (c) global.
- **Recomendación técnica:** (a). (b) es evadible cambiando el id; (c) castiga a todos por uno.
- **Riesgo:** (b) hace que el límite no limite.
- **Bloquea:** activación. **Posponible:** no.

### DEC-TURN-03 · Límite blando de la UI (hoy 4)
- **Opciones:** mantenerlo / alinearlo con el servidor / quitarlo.
- **Recomendación técnica:** mantenerlo sólo si el servidor lo respeta; nunca debe mostrar un aviso que el servidor no vaya a cumplir.
- **Riesgo:** divergencia ⇒ el usuario ve «te quedan 2» y el servidor responde `turn_limit`.
- **Bloquea:** nada. **Posponible:** sí.

---

# 5 · PRIVACY / OBSERVABILITY

> Recomendación técnica común: los valores por defecto de la spec (sin contenido, sin IP, sin identificadores) son los seguros. Posponer una decisión **no** obliga a registrar de más.

### DEC-PRIV-01 · Retención por clase de evento
- **Opciones:** por plazos (a definir) / uniforme / la del host.
- **Riesgo de no decidir:** se aplica la del host y no queda documentada.
- **Bloquea:** producción con tráfico real. **Posponible:** sí, hasta el go-live.

### DEC-PRIV-02 · ¿Se registra la IP?
- **Opciones:** nunca / en claro / sólo hash.
- **Recomendación técnica:** nunca. La IP es dato personal y el asistente no la necesita para operar.
- **Bloquea:** go-live si se registra; no bloquea si no se registra. **Posponible:** sí.

### DEC-PRIV-03 · Hashing (si se registra IP o sesión)
- **Opciones:** hash con sal fija / con sal rotativa / sin hash.
- **Nota:** un hash pseudoanonimiza, **no** anonimiza: sigue siendo dato personal.
- **Bloquea:** go-live si aplica DEC-PRIV-02. **Posponible:** sí.

### DEC-PRIV-04 · ¿Se registra contenido de prompts y respuestas?
- **Opciones:** nunca / muestreo mínimo en sink separado / completo en entorno de evaluación.
- **Recomendación técnica:** nunca en producción; completo sólo en evaluación.
- **Riesgo:** el contenido íntimo de los usuarios es la información más sensible del producto.
- **Bloquea:** go-live si se decide registrar. **Posponible:** sí.

### DEC-PRIV-05 · ¿Se registra el nombre del proveedor?
- **Opciones:** sólo clase (`primary`/`secondary`) / nombre y modelo.
- **Recomendación técnica:** sólo clase: menos acoplamiento y menos fuga de arquitectura.
- **Bloquea:** nada. **Posponible:** sí (hasta G5).

### DEC-PRIV-06 · Muestreo
- **Opciones:** 100 % de errores y muestreo del resto / 100 % de todo / muestreo agresivo.
- **Recomendación técnica:** 100 % de errores y seguridad; el resto puede muestrearse.
- **Bloquea:** nada. **Posponible:** sí.

---

# 6 · CONTRACT

### DEC-CONTRACT-01 · Estado wire `rate_limited` (gap C-1)
- **Opciones:** (a) añadirlo a `AssistantAskResponse`; (b) reutilizar `turn_limit`; (c) no hacer rate limiting por ventana.
- **Recomendación técnica:** (a). (b) miente sobre el motivo. (c) deja el coste sin proteger.
- **Riesgo:** añadir un estado obliga a actualizar UI, conformidad, observabilidad y pruebas en el mismo cambio.
- **Bloquea:** rate limiting y su activación. **Posponible:** sólo si el asistente queda apagado.

### DEC-CONTRACT-02 · Estado wire `version_mismatch` (gap C-2)
- **Opciones:** (a) añadirlo; (b) usar `validation_error`; (c) no verificar versiones.
- **Recomendación técnica:** (a). (b) es aceptable **sólo** como interino y debe registrarse como tal; (c) permite responder con una KB que el cliente no entiende.
- **Bloquea:** el rechazo estricto por versión. **Posponible:** sí, con (b) documentado.

### DEC-CONTRACT-03 · `capabilityVersion` (O-1)
- **Opciones:** (a) añadir `evidenceId`/`version` a `AssistantCapability`; (b) derivarlo del despliegue; (c) no registrar el campo.
- **Recomendación técnica:** (a), en `src/proposals/assistantAvailability.ts` (no en `src/contracts/**`).
- **Bloquea:** trazabilidad de la certificación. **Posponible:** sí.

### DEC-CONTRACT-04 · Cifras de tamaño (cuerpo y pregunta)
- **Origen:** añadida al implementar el scaffold de G4. El endpoint necesita un límite **existente** antes de abrirse, aunque la cifra no esté ratificada.
- **Estado actual del código:** `PROVISIONAL_ENDPOINT_LIMITS` = 16 KiB de cuerpo y 1000 caracteres de pregunta. **No son cifras aprobadas**: son el valor con el que el scaffold puede funcionar hoy sin dejar la entrada sin techo.
- **Opciones:** (a) ratificar los provisionales; (b) fijar otros; (c) delegar el techo a la plataforma y retirar el del endpoint (no recomendado: queda sin control propio).
- **Recomendación técnica:** (a) o (b); lo importante es que exista un techo propio y documentado.
- **Riesgo:** un techo demasiado bajo corta preguntas legítimas; demasiado alto permite cuerpos costosos.
- **Bloquea:** activar el endpoint. **Posponible:** sí mientras el asistente siga apagado.

---

# 7 · PROVIDER

> Nada de este bloque bloquea G4. Todo bloquea G5.

### DEC-PROVIDER-01 · Proveedor
- **Opciones:** cualquiera; el registro no recomienda ninguno.
- **Nota:** el producto ya operó DeepSeek y OpenAI en `ai-moderate`. Es un dato de contexto, **no** un argumento.
- **Bloquea:** G5. **Posponible:** sí.

### DEC-PROVIDER-02 · Modelo y clase
- **Opciones:** por definir; debe caber en `modelClass` del adaptador neutral.
- **Bloquea:** G5. **Posponible:** sí.

### DEC-PROVIDER-03 · ¿Fallback automático entre proveedores?
- **Opciones:** (a) no; (b) sí, con una cadena fija; (c) sí, con degradación a KB antes del segundo proveedor.
- **Recomendación técnica:** (a) por defecto. Un fallback silencioso duplica coste, secretos y superficie.
- **Bloquea:** G5. **Posponible:** sí.

### DEC-PROVIDER-04 · Reintentos
- **Opciones:** un intento / N intentos sólo en timeout y caída / reintento con espera creciente.
- **Recomendación técnica:** un intento mientras no haya datos; si se autorizan más, siempre dentro del presupuesto total.
- **Bloquea:** G5. **Posponible:** sí.

### DEC-PROVIDER-05 · Degradación cuando el proveedor falla
- **Opciones:** (a) `failure` con reintento; (b) responder la canónica de la KB marcada como tal; (c) mezcla por número de intento.
- **Recomendación técnica:** (b) mejora la experiencia sin inventar contenido, pero **es una decisión de producto**: cambia lo que el usuario lee.
- **Bloquea:** G5. **Posponible:** sí.

---

# 8 · Ruta mínima

| Para conseguir… | Decisiones necesarias |
|---|---|
| Escribir G4 (endpoint apagado) | **Hecho** (`DEC-INFRA-01 = RESOLVED_VERCEL`) |
| Encender con KB, sin proveedor | + `DEC-INFRA-03`, `DEC-INFRA-05`, `DEC-RATE-01…06`, `DEC-TURN-01…02`, `DEC-CONTRACT-01`, `DEC-CONTRACT-04` |
| Tráfico real en producción | + `DEC-PRIV-01…06`, `DEC-INFRA-04` |
| Conectar IA (G5) | + `DEC-PROVIDER-01…05`, `DEC-INFRA-02` |
| Trazabilidad completa | + `DEC-CONTRACT-02`, `DEC-CONTRACT-03` |

---

# 9 · Veredicto

`ASSISTANT_OWNER_DECISION_REGISTER_READY`

28 decisiones registradas y abiertas, 1 resuelta (`DEC-INFRA-01 = RESOLVED_VERCEL`), ninguna tomada por el agente. Nada desplegado.

**Para trabajar:** no usar esta lista como cola. La cola real son las **9 decisiones** de `ASSISTANT_DECISION_MINIMUM_SET_R1.md`, y de ellas sólo **5** desbloquean el trabajo disponible ahora.
