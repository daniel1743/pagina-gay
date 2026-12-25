# CHACTIVO V2 — AGENTE 3
## ASSISTANT DECISION MINIMUM SET (R1)

**Estado:** consolidación del registro. **No implementa, no decide, no desplega.**
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Base:** `ASSISTANT_OWNER_DECISION_REGISTER_R1.md` (29 decisiones) + Gates 10–13.
**Objetivo:** decir qué se necesita de verdad para cada nivel, y qué no.

---

# 0 · Correcciones de estado

| Ítem | Estado | Nota |
|---|---|---|
| `DEC-INFRA-01` | **`RESOLVED_VERCEL`** | Resuelta por el owner: `VERCEL_SERVER_RUNTIME`. **No se vuelve a contar como abierta.** |
| `VERCEL_BUILD_MIGRATION_NOT_APPLIED` | **Tarea, no decisión** | El build sigue emitiendo artefactos de Cloudflare. Es trabajo de ingeniería, no una elección del owner. Requiere L5, no L1–L3. |
| Registro anterior | **29 decisiones, 1 resuelta** | De las 28 restantes, **26 colapsan en 9 decisiones reales** y **2 salen del camino crítico**. |

---

# 1 · De 28 a 9: eliminación de duplicados

La mayoría de las 28 no son decisiones distintas: son **parámetros de la misma decisión** o **consecuencias** de otra.

## 1.1 · Tabla de consolidación

| Bucket | Decisiones del registro que lo componen | Qué se decide realmente |
|---|---|---|
| **S-1 · STORE** | `DEC-INFRA-03` | Qué tecnología guarda contadores (Gate 10) |
| **S-2 · SUJETO** | `DEC-RATE-01` **+** `DEC-TURN-02` | **Quién** se cuenta |
| **S-3 · PERFIL** | `DEC-RATE-02`, `-03`, `-04`, `-05`, `-06`, `DEC-TURN-01`, `DEC-TURN-03` | Qué cifras y qué comportamiento (Gate 11) |
| **S-4 · `rate_limited`** | `DEC-CONTRACT-01` | Si existe el estado wire de ventana |
| **S-5 · TAMAÑOS** | `DEC-CONTRACT-04` | Ratificar o cambiar 16 KiB / 1000 caracteres |
| **S-6 · PROVEEDOR** | `DEC-PROVIDER-01`, `-02`, `DEC-INFRA-02` | Qué proveedor, qué clase de modelo y dónde vive la clave |
| **S-7 · COMPORTAMIENTO DEL PROVEEDOR** | `DEC-PROVIDER-03`, `-04`, `-05` | Fallback, reintentos y degradación |
| **S-8 · PRIVACIDAD** | `DEC-PRIV-01…06` | Qué se registra, cuánto se retiene |
| **S-9 · OPERACIÓN** | `DEC-INFRA-04`, `DEC-INFRA-05` | Entorno de QA e interruptor de apagado |
| **S-10 · ANCLAJE** *(nueva)* | — | Gate 13: texto / id / plantilla / generación acotada |

**26 decisiones → 9 buckets.** Fuera del camino crítico:

| Ítem | Veredicto | Motivo |
|---|---|---|
| `DEC-CONTRACT-02` (`version_mismatch`) | **Backlog** | El interino `validation_error` es conforme y está documentado. No bloquea ningún nivel. |
| `DEC-CONTRACT-03` (`capabilityVersion`) | **Backlog** | Trazabilidad; no bloquea ningún nivel. |

## 1.2 · Por qué cada fusión es legítima

**`DEC-RATE-01` + `DEC-TURN-02` → S-2.** Preguntaban lo mismo con dos nombres: «sujeto del límite de tasa» y «alcance del cupo de turnos». Mientras ambos sean el mismo sujeto, **hay una sola decisión**. Pueden derivarse claves distintas (el cupo por sesión, el volumen por IP), pero la **derivación del sujeto** es una. Tenerlas separadas garantiza dos respuestas contradictorias.

**`DEC-RATE-02/03/04/05/06` + `DEC-TURN-01/03` → S-3.** No son decisiones arquitectónicas: son **números y una política** que cabe en una tabla. Gate 11 las presenta como tres perfiles. Elegir un perfil contesta las siete a la vez, y cualquier cifra sigue siendo modificable después.

**`DEC-RATE-05` (reset) ya está resuelta por el contrato.** `ASSISTANT_RESET_SCOPE = 'visual_only'`. Lo único que falta es **ratificarla**; no es una elección abierta.

**`DEC-TURN-03` (tope blando de la UI) es consecuencia.** Si el servidor define el cupo, la UI muestra ese número. No hay decisión independiente.

**`DEC-PROVIDER-01` + `-02` + `INFRA-02` → S-6.** Elegir proveedor sin modelo no significa nada, y elegir proveedor determina **dónde va la clave**: variable de entorno del proyecto de Vercel, que ya es el mecanismo declarado en `environment-manifest.json`.

**`DEC-PRIV-01…06` → S-8.** Cinco de las seis ya tienen un valor por defecto **seguro** en la especificación aprobada: no registrar IP, no registrar contenido, sólo clase de proveedor, 100 % de errores. La decisión es **ratificar los valores por defecto**, no inventarlos. Excepción: `DEC-PRIV-02` deja de ser trivial si S-2 elige IP como sujeto.

**S-10 es nueva y es real.** Gate 13 encontró que el anclaje actual pide al modelo copiar párrafos literales. Cambiarlo (o no) es una decisión que el registro no contenía y que **bloquea el diseño del adaptador**: no se puede construir un adaptador sin saber si devuelve texto o un id.

---

# 2 · Niveles

## LEVEL 1 — Implementar el store apagado
Interfaz de contadores + implementación cerrada + pruebas con dobles. Sin cifras reales, sin activación, sin proveedor.

| Necesita | Por qué |
|---|---|
| **S-1 · STORE** | Para instalar un cliente real y probar contra el backend. La *interfaz* se puede escribir con una clave opaca y sin decidir nada; el *backend* no. |

**No necesita** S-2: la interfaz recibe `subjectKey: string` y no le importa cómo se deriva.
**No necesita** ninguna cifra: los tests usan números propios.

---

## LEVEL 2 — Activar el endpoint en QA sin proveedor

| Necesita | Por qué |
|---|---|
| **S-1 · STORE** | De L1 |
| **S-2 · SUJETO** | Sin sujeto no hay con qué contar |
| **S-3 · PERFIL** | Al menos la mitad de turnos: cuántos y qué ventana |
| **S-5 · TAMAÑOS** | Ratificar los provisionales o fijar otros |
| **S-9 · OPERACIÓN** | Entorno de QA separado e interruptor de apagado |

**Lo que L2 certifica de verdad —y es mucho—:** `405`, `400`, versiones, capacidad cerrada, `assistant_disabled`, `backend_not_ready`, **y el cupo de turnos completo**: contadores, `resetAt`, idempotencia por `clientMutationId`, y el comportamiento ante store caído.

**Lo que L2 NO puede certificar, y hay que decirlo:** con el proveedor sin configurar, `success` es **inalcanzable por diseño**. Cada petición válida termina en `unavailable / backend_not_ready`. No es un fallo de la fase: es la propiedad de seguridad funcionando.

**El límite de tasa por ventana no entra en L2** salvo que se decida S-4: sin `rate_limited` no hay forma honesta de responder a un rechazo por ventana. Se puede certificar el **mecanismo** (contadores por ventana en el store) sin exponerlo por el wire.

**Opción que el owner puede abrir, no incluida en ningún nivel:** un **clasificador local determinista** —sin red, sin clave, sin IA— que mapee pregunta a tema y permita `success` en QA. No es un proveedor real y no activa IA, pero sí es funcionalidad nueva y requiere aprobación explícita. Sin ella, L2 prueba todo menos la respuesta.

---

## LEVEL 3 — Conectar un proveedor en QA

| Necesita | Por qué |
|---|---|
| Todo L2 | — |
| **S-10 · ANCLAJE** | **Bloquea el diseño del adaptador**: ¿devuelve texto o un id? |
| **S-6 · PROVEEDOR** | Qué proveedor, qué clase y dónde vive la clave |
| **S-7 · COMPORTAMIENTO** | Fallback, reintentos, degradación: determinan qué ve el usuario cuando el proveedor falla |

**No necesita** S-4 ni S-8: en QA no hay tráfico real ni dato personal de terceros.

---

## LEVEL 4 — Tráfico controlado

| Necesita | Por qué |
|---|---|
| Todo L3 | — |
| **S-4 · `rate_limited`** | Sólo si el perfil incluye ventana de tasa |
| **S-8 · PRIVACIDAD** (parcial) | Si el sujeto incluye IP, `DEC-PRIV-02/03` dejan de ser triviales |
| **Tarea:** migración del build a Vercel | El tráfico controlado ya puede correr sobre el artefacto actual, pero no publicarse como Vercel |

**Riesgo de este nivel:** es el primero en el que un usuario real puede recibir un rechazo. Cualquier límite mal calibrado se convierte en queja. Es el nivel donde la métrica `rate_limited`/`turn_limit` importa más que la disponibilidad.

---

## LEVEL 5 — Producción

| Necesita | Por qué |
|---|---|
| Todo L4 | — |
| **S-8 · PRIVACIDAD** (completa) | Ratificar retención, contenido, muestreo |
| **S-9 · OPERACIÓN** | Entorno de producción separado de QA, y el interruptor probado |
| **Tarea:** `VERCEL_BUILD_MIGRATION_NOT_APPLIED` | Producción en Vercel exige el build de Vercel |
| **Tarea:** procedimiento de rollback ensayado | No es una decisión; es una prueba que debe existir antes de abrir |

---

# 3 · Resumen por nivel

| Decisión | L1 | L2 | L3 | L4 | L5 |
|---|:--:|:--:|:--:|:--:|:--:|
| S-1 · STORE | ● | ● | ● | ● | ● |
| S-2 · SUJETO | | ● | ● | ● | ● |
| S-3 · PERFIL | | ● | ● | ● | ● |
| S-5 · TAMAÑOS | | ● | ● | ● | ● |
| S-9 · OPERACIÓN | | ● | ● | ● | ● |
| S-10 · ANCLAJE | | | ● | ● | ● |
| S-6 · PROVEEDOR | | | ● | ● | ● |
| S-7 · COMPORTAMIENTO | | | ● | ● | ● |
| S-4 · `rate_limited` | | | | ◐ | ◐ |
| S-8 · PRIVACIDAD | | | | ◐ | ● |

`●` obligatoria · `◐` condicional (depende de S-3/S-2) · vacío = no se necesita.

---

# 4 · Lo que este documento elimina

| Eliminado | Motivo |
|---|---|
| `DEC-INFRA-01` como decisión abierta | Resuelta: `VERCEL_SERVER_RUNTIME` |
| `DEC-RATE-05` como decisión independiente | `ASSISTANT_RESET_SCOPE = 'visual_only'` ya la fija; sólo falta ratificar |
| `DEC-TURN-03` como decisión independiente | Consecuencia de S-3 |
| `DEC-TURN-02` como decisión independiente | Fusionada en S-2 |
| `DEC-CONTRACT-02` del camino crítico | Interino conforme ya documentado |
| `DEC-CONTRACT-03` del camino crítico | No bloquea ningún nivel |

---

# 5 · `NEXT_OWNER_DECISIONS_REQUIRED`

Ordenadas por dependencia. **Sólo las que hacen falta para L1 → L2**, en este orden:

1. **S-1 · STORE** — ¿Redis/KV gestionado (recomendado), Postgres? Sin esto no se instala nada. `ASSISTANT_TURN_RATE_STORE_DECISION_R1.md` §7.
2. **S-2 · SUJETO** — ¿sesión firmada con IP como techo secundario (recomendado), sólo IP, cuenta? Determina la clave de todo lo demás. `ASSISTANT_RATE_LIMIT_POLICY_OPTIONS_R1.md` §6.
3. **S-3 · PERFIL** — A, B o C (o cifras propias). `ASSISTANT_RATE_LIMIT_POLICY_OPTIONS_R1.md` §2.
4. **S-5 · TAMAÑOS** — ¿se ratifican 16 KiB / 1000 caracteres?
5. **S-9 · OPERACIÓN** — ¿existe un entorno de QA propio y un interruptor sin redeploy?

**Después de L2, y sólo entonces:**

6. **S-10 · ANCLAJE** — texto / id / plantilla / generación. Bloquea el adaptador. `ASSISTANT_CANONICAL_ANSWER_STRATEGY_DECISION_R1.md`.
7. **S-6 · PROVEEDOR** + **S-7 · COMPORTAMIENTO** — con las ocho verificaciones del Gate 12 antes de elegir.
8. **S-4 · `rate_limited`** — sólo si el perfil de S-3 incluye ventana de tasa.
9. **S-8 · PRIVACIDAD** — ratificación de los valores por defecto; urgente en cuanto el sujeto incluya IP.

---

# 6 · Veredicto

`ASSISTANT_DECISION_MINIMUM_SET_READY`

28 decisiones abiertas se reducen a **9 decisiones reales**, de las que **5** desbloquean todo el trabajo técnico disponible hoy. `DEC-INFRA-01` queda como `RESOLVED_VERCEL` y no vuelve a contarse. Dos decisiones salen del camino crítico con motivo escrito.

Sin código, sin store, sin proveedor, sin contrato modificado, sin Supabase, sin Production, sin deploy, sin commit.
