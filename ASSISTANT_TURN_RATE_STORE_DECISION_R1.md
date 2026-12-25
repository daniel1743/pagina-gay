# CHACTIVO V2 — AGENTE 3
## ASSISTANT TURN & RATE STORE — DECISION PACKAGE (R1)

**Estado:** `DESIGN_ONLY`. Ninguna tabla, ningún SQL, ningún store elegido, ningún código.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Resuelve técnicamente:** `DEC-INFRA-03`, `DEC-RATE-01…06`, `DEC-TURN-01…02`.
**Recomendación:** §7. Marcada `OWNER_APPROVAL_REQUIRED`.

---

# 0 · Corrección de estado

`DEC-INFRA-01 = RESOLVED_VERCEL` (`VERCEL_SERVER_RUNTIME`). **No es una decisión abierta** y este documento no la vuelve a plantear.

Lo que sigue pendiente no es una decisión sino una **tarea**: `VERCEL_BUILD_MIGRATION_NOT_APPLIED` — el build todavía emite artefactos de Cloudflare (`DEPLOYMENT_CONFIGURATION_DIVERGENCE`, ver `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md`).

Esa tarea no bloquea nada de lo que aquí se decide: el store elegido debe funcionar en Vercel **y** en el artefacto actual, porque el código del endpoint no sabe en qué runtime corre. Se elige para serverless distribuido; se pruebe donde se pruebe, la conclusión es la misma.

---

# 1 · Hechos del repositorio

| Hecho | Evidencia | Consecuencia |
|---|---|---|
| **No existe ningún store** | `src/server/assistant/` contiene `handler.ts`, `observability.ts`, `path.ts`, `provider.ts`, `route.ts`, `validation.ts`. No hay módulo de límites. | Cada decisión de esta lista es trabajo futuro íntegro, no un ajuste. |
| El endpoint ya **promete** estados que no puede emitir | `observability.ts:18-19` declara los eventos `rate_limited` y `turn_limit`; el handler nunca los produce. | El catálogo de observabilidad está preparado; el mecanismo no existe. |
| El cupo de turnos **sí tiene** representación en el contrato | `AssistantTurnLimit { remaining, limit, resetAt: string \| null }` | El límite de turnos puede comunicarse con honestidad hoy, incluido cuándo se repone. |
| El rate limit **no** la tiene | gap **C-1**: no existe `rate_limited` en `AssistantAskResponse`, ni `retryAfterSeconds` | Un límite por ventana **no puede activarse** sin `DEC-CONTRACT-01`. Ver §8. |
| El reset del cliente no devuelve cupo | `ASSISTANT_RESET_SCOPE = 'visual_only'` | La clave del límite **no puede** ser `conversationId` (T-07). |
| `conversationId` no es identidad | comentario del contrato + conformidad §2.4 | Tampoco puede ser la clave de idempotencia. |
| El destino es Vercel, migración no aplicada | `DEC-INFRA-01`, `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md` | El store se elige para **serverless distribuido**, no para un proceso largo. |

---

# 2 · Por qué la memoria local no sirve

Esta sección existe porque la opción «en memoria» vuelve a aparecer en cada conversación sobre límites, y siempre por la misma razón: **funciona en las pruebas**.

## 2.1 Cómo ejecuta Vercel este endpoint

- Cada petición puede caer en una **instancia distinta**. La plataforma no garantiza afinidad entre peticiones del mismo cliente.
- Las instancias **se congelan** entre peticiones y **se destruyen** sin aviso, por escala a la baja o por despliegue.
- Fluid compute reutiliza instancias calientes, pero **no promete cuáles ni cuántas**. «A veces se reutiliza» no es una garantía sobre la que construir una cuota.
- Un despliegue —incluido un rollback— crea instancias nuevas y descarta las anteriores con su memoria.

## 2.2 Aritmética del fallo

Con `N` instancias, el límite efectivo es aproximadamente **`N × límite`**, y `N` no lo controla el código: lo decide la plataforma según carga. Con reinicio en frío, el contador **vuelve a cero** aunque el usuario no haya esperado nada. Un atacante no necesita evadir nada: le basta con que el balanceador reparta.

## 2.3 Por qué es **peor** que no tener límite

Un límite falso no es un límite débil. Es una mentira con tres costes distintos:

1. **Falso positivo visible.** Un usuario puede recibir `turn_limit` sin haber agotado nada, porque el cupo que agotó era de otra instancia —y si la clave es la IP compartida (T-16), de otra persona.
2. **Falso negativo caro.** El coste que debía protegerse no se protege: el mismo usuario puede consumir `N` veces el presupuesto.
3. **Suite verde sobre producción falsa.** Este es el riesgo real y el más probable: los tests corren en **un solo proceso**, donde la memoria **sí** funciona correctamente. La suite pasa, el mecanismo se declara «probado», y en producción no existe. Se certifica una garantía que nunca se ejecutó en la forma en que se despliega.

## 2.4 Dónde la memoria sí es legítima

| Uso | ¿Válido? | Por qué |
|---|---|---|
| Caché de la KB (inmutable por versión) | Sí | Repetir el cálculo es correcto; perder la caché sólo cuesta una lectura. |
| Deduplicación dentro de un mismo proceso | Sí, como optimización | Si falla, el comportamiento sigue siendo correcto. |
| Tests unitarios del handler | Sí | Es exactamente lo que se está probando: lógica, no distribución. |
| **Autoridad de un cupo o de una ventana** | **No** | Su corrección depende de ser única y compartida. |

La regla que separa ambas columnas: **la memoria puede acelerar una decisión, nunca tomarla.**

## 2.5 El caso concreto

```
Petición 1 → instancia A   contador A = 1
Petición 2 → instancia B   contador B = 1     ← cliente con cupo 1 sigue pasando
Petición 3 → instancia A   contador A = 2
...
tras 10 minutos de inactividad, todas se destruyen: contadores = 0
```

---

# 3 · Opciones

## A · Memoria in-process
**Descartada como autoridad.** Válida sólo como caché y como implementación de tests (§2.4). No se evalúa más: no cumple el criterio mínimo de «multi-instancia».

## B · Postgres (Supabase o Neon)
Tabla de contadores con incremento condicional en una sola sentencia y clave única por `(sujeto, ventana)`.

- **A favor:** transaccional por naturaleza; el `UPDATE … RETURNING` da leer-decidir-escribir atómico en un solo viaje; si el producto ya tiene Postgres, no hay proveedor nuevo; consultable con SQL para auditar consumo.
- **En contra:** en serverless el acceso pasa por un *pooler* (Supavisor en Supabase, driver HTTP en Neon) — una pieza más que puede fallar y que hay que dimensionar; el TTL no es nativo: hay que limpiar por trabajo programado o al leer; peso operativo mayor para un dato que se puede perder sin consecuencias.
- **Supabase en V2:** hoy está explícitamente **sin conectar** (`runtimeAdapter: "unavailable"`, `autoConnect: false`). Elegir B introduce esa dependencia para algo que no la necesita.

## C · Redis / KV gestionado (Upstash vía Marketplace de Vercel)
- **A favor:** ofrece exactamente las dos primitivas que este problema necesita —incremento atómico y expiración nativa— sin nada más; latencia de milisegundos por operación dentro de la misma región; el plan se paga por comando, y un endpoint de este tamaño consume poquísimos; integración de Marketplace que inyecta credenciales como variables de entorno del proyecto.
- **En contra:** proveedor externo nuevo; consistencia eventual si se usa replicación multi-región (irrelevante para contadores de ventana corta, pero hay que saberlo); los datos viven en un servicio que no es el de la aplicación.
- **Advertencia histórica:** Vercel ha ido trasladando su almacenamiento a integraciones de Marketplace. **Antes de decidir hay que confirmar cuál es la oferta vigente y su cuota**, no asumir nombres antiguos. Y un detalle que engaña: *Edge Config* **no** sirve para contadores —está optimizado para lectura y sus escrituras no son inmediatas.

## D · Otros, sólo si aportan ventaja real

| Opción | ¿Aporta? | Veredicto |
|---|---|---|
| **D1 · Capa de borde (WAF / firewall de la plataforma)** | Sí, pero **no como sustituto** | Cuenta peticiones por IP **antes** de ejecutar la función: protege el coste de cómputo y absorbe ráfagas sin gastar invocaciones. No conoce sujetos, no implementa presupuesto de turnos, no implementa idempotencia, y su 429 llega **fuera del sobre del contrato** (ver §6.3). Es un escudo, no el límite. |
| **D2 · Reutilizar el Postgres que el producto ya tenga** | Sólo cuando exista | Es la variante «sin proveedor nuevo» de B. Hoy no existe en V2. |
| **D3 · Durable Objects / actor** | No | No existe en Vercel. Era la respuesta natural en Cloudflare; con `DEC-INFRA-01` resuelto, queda fuera. |
| **D4 · Fichero o SQLite embebido** | No | Sin disco compartido en serverless. |

---

# 4 · Matriz de los dieciséis criterios

| Criterio | A · Memoria | B · Postgres | C · Redis/KV | D1 · Borde |
|---|---|---|---|---|
| **Compatibilidad Vercel serverless** | Falla el criterio | Alta (con *pooler*) | Alta | Nativa |
| **Persistencia** | Ninguna (se destruye) | Duradera | Efímera por TTL, suficiente | No aplica |
| **Concurrencia** | Por instancia | Correcta | Correcta | Por IP, sin sujeto |
| **Atomicidad** | Trivial y local — inútil | Una sentencia condicional | Incremento atómico nativo | No aplica |
| **TTL** | No | Hay que construirlo | Nativo | No aplica |
| **Contador por ventana** | Falla en distribución | Sí | Sí, es su caso natural | Sólo por IP |
| **Latencia añadida** | 0 | ~5–20 ms por consulta | ~1–5 ms mismo región | ~0 (antes de la función) |
| **Coste operativo** | 0 | Incluido si ya existe; si no, proyecto nuevo | Por comando, muy bajo a este volumen | Incluido en la plataforma |
| **Dependencia externa** | Ninguna | Alta (nueva) | Media (nueva) | Ninguna |
| **Observabilidad** | Engañosa | SQL y métricas del proveedor | Métricas del proveedor; los contadores no se registran | Sólo agregados de borde |
| **Privacidad** | Nada que retener | Retiene clave de sujeto | Retiene clave de sujeto, con TTL corto | Ve IP por diseño |
| **Rollback** | — | Deploy + esquema | Config; evacuar claves | Config |
| **QA** | Válido sólo para tests | Necesita base separada | Necesita namespace/prefijo separado | No se prueba en QA |
| **Production** | **No apto** | Apto | Apto | Complemento |
| **Multi-instancia** | **Falla** | Correcto | Correcto | Correcto |
| **Abuso / replay** | Falla | Correcto si la clave incluye hash | Correcto con TTL de idempotencia | Parcial (sólo volumen) |

La columna A falla el criterio que define el problema. La B y la C empatan en corrección; se diferencian en peso operativo y en qué primitivas hay que construir.

---

# 5 · Modelos conceptuales

Cuatro objetos. Se describen por **clave, valor, operación y expiración** — no por esquema físico. Ninguno de estos modelos es una tabla.

## 5.1 · Contador de turnos

| Aspecto | Definición |
|---|---|
| **Qué cuenta** | Turnos **respondidos** al sujeto. No peticiones, no errores de validación. |
| **Clave conceptual** | `(sujeto, ventana)` — p. ej. el sujeto y el día al que pertenece la petición. La ventana va **en la clave**, no en el valor: así el reinicio es un cambio de clave, no una operación de borrado. |
| **Valor** | Entero consumido, más el límite vigente en el momento del consumo. El límite se guarda con el valor para que un cambio de cifra no reescriba retroactivamente el pasado. |
| **Operación** | **Leer-decidir-incrementar en una sola operación atómica.** Si son dos viajes, dos peticiones simultáneas pueden pasar ambas con `remaining = 1`. |
| **Cuándo se consume** | Antes de llamar al proveedor (reserva), no después. Si se consumiera después, veinte peticiones simultáneas pasarían todas y sólo después se descubriría que sobraban diecinueve. |
| **Devolución** | Sólo por fallo **nuestro** (`timeout`, `internal_error`, caída). Nunca por error del usuario (validación) ni por rechazo de seguridad. La devolución debe ser atómica y con suelo en cero. |
| **Expiración** | La de la ventana más un margen. Pasada la ventana, la clave deja de consultarse aunque el valor siga físicamente un tiempo. |
| **Fallo del store** | **Cierra** (§6), no abre. |

## 5.2 · Ventana de tasa

| Aspecto | Definición |
|---|---|
| **Qué cuenta** | **Peticiones que llegan**, incluidas las que luego se rechazan. Su función es proteger la capacidad y la factura de invocaciones, no la calidad de la conversación. |
| **Clave conceptual** | `(sujeto, identificador de ventana)` — p. ej. sujeto + minuto `1440…`. |
| **Valor** | Contador entero. |
| **Modelo de ventana** | **Ventana fija** es la más simple y suficiente. Su defecto conocido: en el borde, un cliente puede hacer el doble del cupo en dos mitades consecutivas. Ese doblete hay que decidirlo explícitamente como **ráfaga permitida**, no dejar que ocurra por accidente. Si se quiere precisión real, ventana deslizante o cubo de fichas; ambas cuestan más operaciones. |
| **Ráfaga** | Una ventana fija **no** expresa ráfaga. Si el perfil la permite, se modela como un segundo contador corto (p. ej. 10 s) además del principal. |
| **Dos niveles** | Se necesitan al menos dos horizontes (corto y largo). Con sólo el corto, un cliente sostenido pasa indefinidamente; con sólo el largo, una ráfaga instantánea pasa entera. |
| **Expiración** | La de la ventana. Natural en C; programada en B. |
| **Fallo del store** | Cierra |

> **Distinción que no se puede perder:** el contador de turnos mide *cuánto producto ha consumido una persona*; la ventana de tasa mide *cuánta capacidad está usando ahora*. Comparten forma, no significado. Un usuario con cupo intacto puede estar rate-limited; un usuario sin cupo puede estar dentro de su ventana.

## 5.3 · Idempotencia (`clientMutationId`)

| Aspecto | Definición |
|---|---|
| **Qué resuelve** | Un reintento de red no debe consumir dos turnos ni producir dos respuestas distintas (T-08, T-09). |
| **Clave conceptual** | `(sujeto, clientMutationId)`. |
| **Valor** | Hash del contenido de la petición + referencia al resultado lógico emitido. |
| **Regla de decisión** | Mismo id y mismo hash ⇒ **misma respuesta lógica, sin consumir turno otra vez**. Mismo id y hash distinto ⇒ **rechazo** (`validation_error`), nunca reciclar la respuesta de otra pregunta. |
| **Por qué el sujeto va en la clave** | Sin él, dos personas que elijan el mismo `clientMutationId` colisionan entre sí. |
| **Ventana** | Corta: cubre reintentos, no recuerda conversaciones. Del orden de minutos. |
| **Coste** | Una lectura y, si no existe, una escritura. Es el objeto más caro de los cuatro por petición y el único que puede omitirse en una primera fase —a cambio de consumir dos turnos en un reintento. |
| **Fallo del store** | Cierra, o —si el owner lo aprueba explícitamente— degrada a «sin idempotencia», nunca a «sin límite». |

## 5.4 · Expiración

| Aspecto | Definición |
|---|---|
| **Por qué existe** | Sin expiración, cada sujeto deja una clave permanente y el almacén crece sin techo. |
| **Quién la fija** | El servidor. Jamás se acepta un TTL del cliente ni se deriva de un campo suyo. |
| **Dos mecanismos** | (a) **TTL nativo** del almacén (C); (b) **ventana en la clave** + limpieza programada (B). El (b) es más explícito y auditable; el (a) es imposible de olvidar. |
| **Margen** | El TTL debe superar la ventana lo suficiente para que un reloj ligeramente desviado no reinicie el cupo antes de tiempo. |
| **Qué se pierde al expirar** | Nada que importe: un cupo es estado operativo, no un registro contable. Este hecho es el que abarata toda la decisión (§7.3). |

## 5.5 · Invariante de composición

**Una petición ⇒ una operación atómica sobre el store.** La comprobación y el consumo deben viajar juntos. Si el handler hace «consulta si hay cupo» y luego «consume», existe una ventana de carrera.

---

# 6 · Fail-closed del store

## 6.1 · Regla

> **Store inaccesible ⇒ `unavailable / backend_not_ready`.** Jamás «permiso concedido porque no pude comprobar».

Es coherente con lo que el registro ya declara: sin store válido, el endpoint cierra antes que fingir protección. El coste de esta regla es real —una caída de Redis apaga el asistente— y hay que aceptarlo explícitamente, no descubrirlo en producción.

## 6.2 · Orden de degradación

| Situación | Comportamiento |
|---|---|
| Lectura falla antes de decidir | Cerrar. |
| Escritura falla después de decidir (¿se consumió?) | Cerrar. Ante la duda, el turno **no** se entrega. |
| Fallo intermitente | Cerrar en el request afectado; no degradar el endpoint entero. |
| Store disponible, contador corrupto | Cerrar y alertar; nunca interpretar como cero. |

## 6.3 · Lo que el borde **no** puede hacer

Un 429 del WAF (D1) llega **fuera del sobre** de `assistant-api-v1`: es HTML o un JSON ajeno, no un `AssistantAskResponse`. Eso choca con la regla transversal «esta ruta nunca devuelve HTML». Si se adopta la capa de borde, hay que decidir si su respuesta se configura como JSON compatible o si el adaptador de cliente la traduce a un estado cerrado. **No es gratis**; se anota para no descubrirlo después.

---

# 7 · Recomendación técnica

> `OWNER_APPROVAL_REQUIRED`

## 7.1 · Recomendación

**C · Redis/KV gestionado** para los cuatro objetos, con **D1 (capa de borde)** como complemento **opcional** por delante, nunca como sustituto.
**B · Postgres** es la alternativa sólida y sería la recomendación si el producto ya tuviera Postgres conectado.

## 7.2 · Por qué C

1. **Da exactamente las dos primitivas necesarias y ninguna más:** incremento atómico y expiración nativa. Ni transacciones generales, ni esquema, ni migraciones, ni *pooler*.
2. **Una operación por petición.** El coste de latencia es de milisegundos y el de facturación es de comandos, no de instancias.
3. **Es el tipo de dato que menos exige.** Un cupo es estado operativo que caduca; no es un libro mayor. Redis está diseñado exactamente para eso.
4. **Encaja con Vercel sin acoplar el código.** Se inyecta como variable de entorno del proyecto; el handler no sabe qué hay detrás.
5. **Reduce piezas nuevas a una.** B introduce base de datos, esquema, *pooler* y limpieza; C introduce un servicio.

## 7.3 · El argumento que más pesa

Los cuatro objetos **se pueden perder sin romper la corrección**. Perder un contador cuesta, como mucho, un turno de más o de menos; no produce una respuesta errónea ni un dato corrupto. Por eso **la durabilidad fuerte no aporta nada aquí** —y ese es justo el criterio en el que B gana a C. Cuando la durabilidad deja de ser un requisito, la opción con menos piezas gana.

## 7.4 · Qué haría cambiar la recomendación

| Si el owner decide… | Entonces |
|---|---|
| que Supabase se conecta igualmente para auth/perfiles | **B**, por reutilizar lo que ya existe y evitar un proveedor nuevo |
| que el consumo debe auditarse con SQL (informes, disputas, facturación) | **B**: es la única que da consulta histórica sin construir nada |
| que no se quiere ningún proveedor externo nuevo | **D1 solo, con límites de borde**, y **sin presupuesto de turnos** — es decir, se renuncia al cupo de producto |
| que el asistente sólo se abre en QA durante meses | cualquier opción basta; **no decidir todavía es racional** |

## 7.5 · Coste esperado

Cualquiera de las dos opciones cuesta, a este volumen, menos que el proveedor de IA y menos que una hora de trabajo al mes. **El coste no es el criterio de esta decisión**; lo son el número de piezas y el acoplamiento. Se dice explícitamente para que el owner no elija por precio.

---

# 8 · Lo que este documento NO decide

- **Ninguna cifra**: ni turnos, ni peticiones, ni ventanas (`ASSISTANT_RATE_LIMIT_POLICY_OPTIONS_R1.md`, Gate 11).
- **Ningún sujeto** del límite (`DEC-RATE-01` / `DEC-TURN-02`, consolidados en Gate 14).
- **Ningún estado wire nuevo.** `rate_limited` sigue bloqueado por `DEC-CONTRACT-01` (gap C-1). Sin él, el modelo conceptual de §5.2 existe pero **no puede activarse**.
- **Ningún proveedor cloud concreto ni cuota.** Sólo la categoría.
- **Ninguna tabla, ningún SQL, ningún esquema.**

---

# 9 · Veredicto

`ASSISTANT_TURN_RATE_STORE_DECISION_READY`

**Recomendación:** C (Redis/KV gestionado), con B (Postgres) como alternativa condicionada. `OWNER_APPROVAL_REQUIRED`.

Sin código, sin tablas, sin SQL, sin store elegido, sin proveedor, sin secrets, sin deploy, sin Production.
