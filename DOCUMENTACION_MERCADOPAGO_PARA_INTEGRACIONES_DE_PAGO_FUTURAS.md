# MERCADO PAGO — DOCUMENTACIÓN DE REFERENCIA PARA INTEGRACIONES DE PAGO FUTURAS

**Registro:** `MERCADOPAGO_NOT_IMPLEMENTED_IN_CHACTIVO` · `FUTURE_PAYMENT_REFERENCE_ONLY`
**Fecha:** 2026-10-28
**Modo:** `DOCUMENTATION / KNOWLEDGE_TRANSFER / NO_IMPLEMENTATION / NO_PAYMENT_CHANGES`
**Ubicación:** raíz del repositorio de Chactivo — `DOCUMENTACION_MERCADOPAGO_PARA_INTEGRACIONES_DE_PAGO_FUTURAS.md`

> **Este documento no implementa nada.** No modifica backend, no modifica frontend, no crea SQL, no toca Supabase, no toca Production, no configura Mercado Pago, no copia secretos y no crea variables de entorno.

---

# 1 · Origen, propósito y alcance

## 1.1 Qué es

Documentación técnica de referencia futura para Chactivo. Rescata, clasifica y adapta el conocimiento recuperado del proyecto **CRICKER/CRIPQER** sobre Mercado Pago.

## 1.2 Qué deja explícito

```
MERCADOPAGO_NOT_IMPLEMENTED_IN_CHACTIVO
FUTURE_PAYMENT_REFERENCE_ONLY
```

## 1.3 Las seis advertencias de entrada

1. **Este documento existe para una futura integración de Mercado Pago en Chactivo.** No describe nada que exista hoy.
2. **Proviene del conocimiento recuperado de CRICKER/CRIPQER**, no de una integración propia ni de la documentación oficial del proveedor.
3. **NO demuestra que Mercado Pago funcione actualmente en Chactivo.** No hay pasarela, ni cobro, ni plan de pago en Chactivo. No forma parte del contrato de capacidades ni del camino crítico del lanzamiento público.
4. **NO autoriza copiar código de CRICKER sin revisión.** El código de CRICKER está completo en apariencia y nunca llegó a cobrar. Copiarlo reproduce un callejón sin salida.
5. **Contiene errores históricos, fixes verificados, patrones reutilizables y problemas que nunca se resolvieron.** Cada afirmación va etiquetada; no todas valen lo mismo.
6. **Debe leerse antes de diseñar o implementar pagos en Chactivo.** Antes de la arquitectura, no después del primer fallo.

## 1.4 Ruta documental, y por qué está aquí

El repositorio tiene una carpeta documental canónica (`documentacion_md/`) con trece categorías numeradas, pero **ninguna es de arquitectura o integraciones futuras**. `02-planes-estrategia` contiene estrategia comercial (DAU, retención, anti-evasión) y `11-pendientes-por-implementar` es una lista de tareas pendientes. Ninguna es una ubicación inequívoca para una referencia técnica de integración de pagos, así que se aplica la regla del encargo: **raíz del proyecto, con la ruta documentada aquí**. No se crea jerarquía nueva.

## 1.5 Etiquetas de evidencia

| Etiqueta | Significado |
|---|---|
| `VERIFIED_LESSON` | Verificado por respuesta real del proveedor o por tests con dientes, dentro de CRICKER. Reusable con confianza |
| `HISTORICAL_FACT` | Hecho documentado de CRICKER. Cierto sobre CRICKER; no implica nada sobre Chactivo |
| `CRICKER_SPECIFIC` | Propio de CRICKER. **No se porta** |
| `OPEN_PROBLEM` | Nunca se resolvió. Si Chactivo lo encuentra, no está solo — y no hay solución heredable |
| `FUTURE_CHACTIVO_DECISION` | Decisión que Chactivo tendrá que tomar. **No está tomada** |
| `NOT_VERIFIED` | Se afirmó, se probó parcialmente o se asumió, pero **no quedó demostrado** |

**Regla de oro heredada del dossier de origen:** casi todo el conocimiento de Mercado Pago en CRICKER es **reportado por agentes**, no verificado. Sólo son evidencia fuerte las **respuestas del proveedor transcritas** (código HTTP, cuerpo, `requestId`, `elapsedMs`), los **recuentos de tests citados con cifras** y los **hashes o mediciones**. Las conclusiones de un agente son afirmaciones a verificar, nunca prueba.

---

## 1.6 Origen del proyecto y de las fuentes

`HISTORICAL_FACT`

| Dato | Valor |
|---|---|
| Proyecto nombrado en el encargo | CRICKER |
| **Nombre real del proyecto en disco** | `cripqer` / **CRIPQER** |
| Raíz principal analizada | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\generador de QR` |
| Auditoría de origen | `CRICKER_MERCADOPAGO_KNOWLEDGE_RECOVERY_AUDIT_R1` |
| Modo de la auditoría | `READ_ONLY / DOCUMENT_FORENSICS / NO_IMPLEMENTATION / NO_MUTATION` |
| Fecha del barrido | 2026-10-28 |
| Veredicto de origen | `CRICKER_MERCADOPAGO_KNOWLEDGE_RECOVERY_READY` |

**Nota sobre el nombre:** el encargo dice *Cricker*; el proyecto en disco se llama `cripqer`. Aquí se usa **CRICKER/CRIPQER** para nombrar el mismo proyecto sin ambigüedad.

## 1.7 Cifras reconciliadas finales

`HISTORICAL_FACT` **Sólo estas.** Son las únicas válidas.

| Métrica | Valor |
|---|---|
| Markdown escaneados | **3.571** |
| Raíces distintas barridas | **18** (incluye worktrees y copias de `Downloads`) |
| Contenidos únicos por SHA-256 | **1.154** |
| **Títulos relevantes** | **70** |
| `DIRECT_MP` | **55** |
| `INDIRECT_MP_DEPENDENCY` | **15** |
| `HISTORICAL_ONLY` | **56** |
| Errores históricos | **44** |
| Clases de errores | **12** (A–L) |
| Fixes verificados | **6** |
| Blockers abiertos | **8** |

## 1.8 Sobre cifras corregidas

`VERIFIED_LESSON` Durante el barrido circularon recuentos intermedios que fueron **posteriormente corregidos**, por ejemplo al contabilizar como relevantes documentos que sólo mencionan Mercado Pago de pasada.

**Regla:** la tabla de §1.7 es la única fuente válida. Cualquier cifra distinta que aparezca en otro sitio es anterior a la reconciliación y **no debe citarse**. Un recuento inflado hace parecer que el corpus sostiene más de lo que sostiene.

## 1.9 Límites heredados del barrido

`HISTORICAL_FACT`

- **No se leyó código** (`.ts`, `.tsx`, `.sql`) salvo lo que los Markdown citan literalmente.
- **No se abrió ningún `.env` ni el almacén de secretos.** Sólo se registró su existencia.
- **No se usó Internet.** Las «documentaciones oficiales» citadas son las que los informes dicen haber consultado.

---

# 2 · Principios que Chactivo debe heredar

Ocho. Los siete primeros son `VERIFIED_LESSON` — verificados en CRICKER o confirmados por respuestas reales del proveedor. **Chactivo no debería negociarlos cuando llegue el momento.**

## 2.1 `FRONTEND_IS_NOT_PAYMENT_AUTHORITY`

`VERIFIED_LESSON` En CRICKER **nunca** se concedió plan por el redirect del navegador. Dos auditorías independientes lo confirman: los parámetros de query jamás se confiaron y jamás mutaron estado de pago (`BILLING_MERCADOPAGO_PAYPAL_AUDIT_V1:140`; veredicto PASS sobre `checkout.ts:432-437`).

**Chactivo nunca debe conceder Premium ni plan por:**

- el redirect del navegador;
- `?success=true` o cualquier query param;
- estado enviado por el frontend;
- `localStorage`, `sessionStorage` o IndexedDB;
- metadata, `external_reference` o `back_url` controlados por el cliente;
- el contenido de un email.

**La autoridad viene del backend + el proveedor + el billing interno. Siempre.**

`FUTURE_CHACTIVO_DECISION` Una entidad de UI que afirme «eres Premium» es una vista, no una fuente. La decisión de plan debe pasar por la capa interna de entitlement.

## 2.2 `TRUSTED_SUBSCRIPTION_OWNERSHIP`

`VERIFIED_LESSON` CRICKER resolvía el dueño de una suscripción **sólo** por dos vías: el `trustedUserId` de la sesión, o una suscripción previa ya existente (`MP_M3C:31`, `MP_M3A:100-107`).

**Chactivo nunca debe derivar ownership de:**

- el email enviado por el frontend;
- el navegador o una sesión anónima;
- query params;
- metadata del cliente;
- un `external_reference` generado en el cliente.

**Debe vincularse a la identidad interna confiable de Chactivo.**

`FUTURE_CHACTIVO_DECISION` En Chactivo V2 la identidad participable es la de la cuenta registrada — la misma que ya gobierna el gate de elegibilidad. La suscripción debería colgar de esa identidad, no de la sesión del checkout.

## 2.3 `WEBHOOK_FAIL_CLOSED`

`VERIFIED_LESSON` El verificador de CRICKER (78 tests; mutar el separador del manifiesto hace fallar 21):

| Elemento | Regla heredada |
|---|---|
| **Firma** | `x-signature` con `ts` y `v1` |
| **HMAC** | HMAC-SHA256 sobre el manifiesto `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` |
| **Comparación** | En **tiempo constante** |
| **`data.id`** | Es un **query param**, no una cabecera |
| **Timestamp / frescura** | Tolerancia explícita e inyectable (300 s en el endpoint de CRICKER) |
| **Replay protection** | Rechazo por tolerancia temporal **más** idempotencia por evento |
| **Idempotencia** | Clave determinista por evento + reclamo atómico en base de datos |
| **Respuesta** | El 401 **no revela el motivo**. Los motivos (`MISSING_SECRET`, `MISSING_SIGNATURE_HEADER`, `MALFORMED_SIGNATURE_HEADER`, `MISSING_TIMESTAMP`, `INVALID_TIMESTAMP`, `MISSING_HASH`, `SIGNATURE_MISMATCH`, `TIMESTAMP_OUT_OF_TOLERANCE`) quedan **sólo en el log interno** |
| **Antes de verificar** | **No se muta billing ni entitlement** |
| **Contrato HTTP** | `200` APPLIED/DUPLICATE/IGNORED · `401` REJECTED · `400` INVALID_REQUEST · `503` RETRY (sólo transitorios) · `500` FAILED · `405` METHOD_NOT_ALLOWED |

`VERIFIED_LESSON` Y el complemento indispensable: **un fetch autoritativo**. Las notificaciones de pago son «delgadas»: no traen el estado de la suscripción. Hay que resolver el `preapproval_id` contra el proveedor. En CRICKER, revertir ese cambio hacía fallar 3 tests.

`NOT_VERIFIED` La firma nunca se verificó contra una entrega real de Mercado Pago: sólo contra el spec del SDK y fixtures. Y la procedencia de `data.id` se determinó por **uso consistente en 7 ejemplos de SDK**, no por una frase de la documentación.

## 2.4 `IDEMPOTENCY_REQUIRED`

`VERIFIED_LESSON` **Un mismo evento de Mercado Pago no puede acreditar dos veces.**

CRICKER lo resolvió con dos piezas: identificador determinista `"<data.id>:<x-request-id>"` y un reclamo atómico (`claim_billing_event`) antes de aplicar nada. El estado `DUPLICATE` es una respuesta **correcta**, no un error.

`FUTURE_CHACTIVO_DECISION` En Chactivo, el identificador del webhook debería ser una **clave de idempotencia** en la capa de billing, no un campo de auditoría decorativo.

## 2.5 `PAYMENT_STATE_SEPARATE_FROM_ENTITLEMENT`

`VERIFIED_LESSON` Esta es la separación que **salvó** a CRICKER. El proveedor falló durante semanas; el entitlement nunca se contaminó, porque eran capas distintas:

```
Provider → Billing → Subscription → Entitlement → UI
```

Mercado Pago comunica **hechos de pago**. Chactivo decide **acceso** mediante capas internas.

**Nunca acoplar `UI → proveedor → privilegio` en línea recta.** Ese acoplamiento convierte un fallo del proveedor en un fallo de producto.

## 2.6 `TOKEN_PREFIX_IS_NOT_ENVIRONMENT_PROOF`

`VERIFIED_LESSON` En CRICKER se afirmó que `APP_USR-` significaba «credenciales de producción». **Es falso**, y la afirmación fue retractada expresamente. Lo mismo con deducir la aplicación desde la estructura del token: no está documentado como contrato.

`APP_USR-` o `TEST-` por sí solos **no demuestran**:

- ambiente;
- app correcta;
- producto;
- permisos;
- comprador;
- vendedor.

`VERIFIED_LESSON` **Lo que sí lo demuestra:** la identidad devuelta por `GET /users/me` y por `GET /applications/{id}`.

## 2.7 `VALIDATE_CONFIG_BEFORE_PROVIDER_CALL`

`VERIFIED_LESSON` En CRICKER se construyó la URL `/preapproval_plan/undefined` porque faltaba una variable en el entorno local. El 404 resultante **se interpretó como hallazgo** («el plan no existe»). No lo era: era un artefacto del entorno.

**Si falta configuración crítica, fallar cerrado ANTES de llamar a Mercado Pago.** Nunca interpolar `undefined` en una URL del proveedor.

`FUTURE_CHACTIVO_DECISION` Chactivo ya tiene la doctrina: la superficie falla cerrada con códigos explícitos en lugar de inventar estado. La misma regla aplica aquí — un `PLAN_MAPPING_REQUIRED` antes de la llamada es infinitamente mejor que un `400` opaco después.

## 2.8 `PERSISTENT_SANITIZED_OBSERVABILITY`

`VERIFIED_LESSON` El diagnóstico de CRICKER se bloqueó porque los request-logs de Vercel devolvían `ExceedsBillingLimitError` por límite del plan. **La instrumentación emitía; no se podía leer.**

**No depender de logs efímeros.** Registrar de forma segura y consultable:

- `requestId`;
- etapa;
- HTTP status;
- provider code;
- clasificación;
- timestamps;
- `elapsedMs` cuando lo haya.

**Sin secretos, sin PAN, sin CVV, sin tokens sensibles.**

`NOT_VERIFIED` Ni siquiera la línea de diagnóstico interna llegó a confirmarse en Preview. La capa de observabilidad quedó «abierta e irrecuperable» en CRICKER.

---

# 3 · Arquitectura conceptual recomendada

`FUTURE_CHACTIVO_DECISION` **No se implementa nada.**

## 3.1 El flujo, en una línea

```
Usuario autenticado
   → Chactivo Billing API
       → Mercado Pago
           → Webhook verificado
               → Billing state interno
                   → Subscription
                       → Entitlement
                           → UI
```

## 3.2 Las cinco capas, separadas

| Capa | Qué sabe | Qué NO decide |
|---|---|---|
| **Payment Provider** | Hechos de pago del proveedor: estados, pagos, suscripciones remotas | Nada sobre producto ni privilegios |
| **Billing** | Correlación entre evento del proveedor y cuenta interna; idempotencia; historial | Qué plan tiene el usuario |
| **Subscription** | Estado de la relación comercial: activa, pendiente, cancelada | Qué puede hacer el usuario |
| **Entitlement** | Qué plan y qué capacidades tiene la cuenta | Cómo se cobró |
| **Product / UI** | Qué mostrar y qué permitir | Si el pago ocurrió |

## 3.3 Por qué NO deben acoplarse directamente

`VERIFIED_LESSON` Porque en CRICKER el proveedor falló durante semanas y **el producto no se contaminó**. Si el entitlement colgara directamente del estado remoto de Mercado Pago, cada `400` del proveedor habría sido una caída de plan para usuarios reales.

`HISTORICAL_FACT` La prueba está en la medición: **14 cuentas reales, 14 Free, 0 Premium**. Ni un solo usuario recibió Pro por un estado inventado o prematuro. Es el resultado correcto de una arquitectura que falla cerrada.

`FUTURE_CHACTIVO_DECISION` Para Chactivo, el entitlement no debe vivir dentro de los adaptadores del proveedor, sino en una capa propia que el resto del producto consulte sin saber qué pasarela hay detrás.

---

# 4 · Flujo futuro sugerido

`FUTURE_CHACTIVO_DECISION` Doce pasos conceptuales. **Sin endpoints finales, sin nombres de tablas, sin contratos de API.** Eso se define en el gate de §15.

| # | Paso | Quién manda |
|---|---|---|
| 1 | El usuario está autenticado con identidad interna confiable | Chactivo |
| 2 | El backend crea la intención de checkout o de suscripción | Chactivo |
| 3 | La identidad interna viaja vinculada de forma segura (en el servidor, no en el cliente) | Chactivo |
| 4 | El proveedor procesa el pago o la autorización | Mercado Pago |
| 5 | El redirect **sólo informa a la UX**. No concede nada | — |
| 6 | El webhook llega | Mercado Pago |
| 7 | Se valida la firma | Chactivo (fail-closed) |
| 8 | El evento se deduplica | Chactivo (idempotencia) |
| 9 | El backend verifica contra el proveedor cuando corresponde | Chactivo (fetch autoritativo) |
| 10 | Billing actualiza el estado interno | Chactivo |
| 11 | Entitlement decide el acceso | Chactivo |
| 12 | El frontend consulta el entitlement — **no al proveedor** | UI |

**Dos ausencias deliberadas:**

- **No hay paso donde el navegador decida nada.** En CRICKER nunca lo hizo y no debe introducirse ahora.
- **No hay paso donde el webhook conceda directamente.** Siempre pasa por billing → entitlement.

---

# 5 · Webhooks

`VERIFIED_LESSON` / `NOT_VERIFIED` Todo lo recuperable, con su estado real.

## 5.1 Lo que hay que heredar

| Aspecto | Regla | Estado |
|---|---|---|
| **Endpoint dedicado** | Un único endpoint de intake, sin caminos paralelos | `VERIFIED_BY_TESTS` |
| **Verificación de firma** | Obligatoria, antes de cualquier mutación | `VERIFIED_BY_TESTS` |
| **`x-signature`** | Contiene `ts` y `v1` | `VERIFIED_BY_TESTS` |
| **`ts`** | Se extrae y se valida | `VERIFIED_BY_TESTS` |
| **`data.id`** | **Query param**, no cabecera | `VERIFIED_BY_TESTS` en formato documental · **`NOT_VERIFIED` en real** |
| **`request-id`** | Forma parte del manifiesto firmado | `VERIFIED_BY_TESTS` |
| **Frescura** | Explícita e inyectable (300 s en CRICKER) | `VERIFIED_BY_TESTS` |
| **Replay** | Tolerancia + idempotencia | `VERIFIED_BY_TESTS` |
| **Idempotencia** | Clave determinista + reclamo atómico | `VERIFIED_BY_TESTS` |
| **Respuestas controladas** | 200/401/400/503/500/405 con semántica fija | `VERIFIED_BY_TESTS` |
| **Cuerpo no confiable** | **Nunca** se usa antes de verificar | `VERIFIED_BY_TESTS` |
| **Silencio en el rechazo** | El 401 no revela el motivo al exterior | `VERIFIED_BY_TESTS` |

## 5.2 La separación obligatoria

| Estado | Qué significa | Cuántas cosas hay aquí |
|---|---|---|
| **`VERIFIED_BY_TESTS`** | Hay tests con dientes: mutar el código correcto los rompe | Verificador (78; mutación del separador → 21 fallos), frescura (desactivarla → 6 fallos), idempotencia, contrato HTTP (65 declarados) |
| **`VERIFIED_WITH_REAL_PROVIDER_EVENT`** | Se vio una entrega real de Mercado Pago y se verificó contra ella | **NADA. Cero.** |

> `NOT_VERIFIED` **En CRICKER no hubo webhook real.** Ningún documento del corpus registra una entrega efectiva. Toda la sección es «diseño sólido, no certificado». **No debe afirmarse lo contrario.**

## 5.3 Las dos trampas de integración

`OPEN_PROBLEM` **`notification_url` no aparecía en el código.** La entrega dependía de que el panel de Mercado Pago tuviera la URL configurada, y no consta que la tuviera. Un webhook correcto que nadie invoca es indistinguible de un webhook inexistente.

`VERIFIED_LESSON` **Un webhook sin firma verificada sería una vía para conceder Pro con un POST fabricado.** Lo dice la propia auditoría de CRICKER. Es la razón por la que el fail-closed no es paranoia.

---

# 6 · Preapproval / suscripciones

`HISTORICAL_FACT` En Mercado Pago, una suscripción es una **preapproval** creada a partir de un **plan remoto**.

## 6.1 La cadena de dependencias real

```
Aplicación (app)
   └ dueña de → Plan remoto (preapproval_plan)
                    └ habilita → Preapproval (la suscripción del comprador)
                                     └ genera → Pagos autorizados
```

`VERIFIED_LESSON` **El vínculo aplicación ↔ plan es duro.** La creación de una preapproval está acotada a la **aplicación dueña del plan**.

## 6.2 La lección histórica central

> `VERIFIED_LESSON` **Un plan puede existir y ser legible, y seguir sin ser válido para crear una preapproval** si pertenece a otra aplicación, o si el producto, el scope o el contexto no corresponden.

`HISTORICAL_FACT` Caso probado: un plan creado bajo la aplicación `creovision.io` intentando usarse con credenciales de la aplicación FINANTEL. Ambas apps eran del **mismo vendedor**. Resultado: `400 Resource not found`. Los identificadores numéricos constan en el maestro (§17), no aquí.

`VERIFIED_LESSON` La corrección — crear el plan con la app correcta — **funcionó**: 201 y readback 10/10.

`OPEN_PROBLEM` Pero **no desbloqueó la preapproval**: el `400` persistió. Solución parcial, presentada como parcial.

## 6.3 Los ejes que hay que poder responder

`FUTURE_CHACTIVO_DECISION` Antes de crear una preapproval en Chactivo:

| Eje | Pregunta |
|---|---|
| **Remote plan** | ¿Existe y en qué aplicación? |
| **Preapproval** | ¿Qué cuerpo exacto lleva? |
| **Relación plan ↔ app** | ¿Coincide el `application_id` del plan con la app que emite las credenciales? |
| **Producto / permisos** | ¿La app tiene habilitado el producto de suscripciones y el scope necesario? |
| **Comprador** | ¿Quién paga, y su email viene de una sesión real? |
| **Vendedor** | ¿Qué cuenta recibe el dinero? |
| **Ownership** | ¿Cómo se ata la suscripción a la cuenta de Chactivo? |

## 6.4 Estados, cancelación y reanudación

`OPEN_PROBLEM` **Zona sin cerrar en CRICKER:**

- **`canceled` vs `cancelled`.** La documentación de `PUT /preapproval/{id}` escribe `canceled` (una «l»); los tipos del SDK escriben `cancelled`. El mapa canónico sólo conocía `cancelled`.
- **Consecuencia:** un `canceled` del proveedor no cambiaría la fila canónica y **el usuario conservaría Pro**. Es un **modo de fallo silencioso** — el peor tipo.
- **`pending` sin camino de reanudación.** Si el usuario cierra el checkout sin autorizar, la fila queda `pending` y un nuevo intento recibe `409 ALREADY_IN_PROGRESS`. Sin job de reconciliación ni expiración, ese usuario queda bloqueado.

`FUTURE_CHACTIVO_DECISION` Chactivo debe normalizar ambas formas del vocabulario de cancelación **y** diseñar la salida del `pending` desde el primer día. No es pulido: es lo que separa «cancelé» de «sigo pagando».

## 6.5 El trial

`HISTORICAL_FACT` El plan de CRICKER declaraba 10 días de trial. La preapproval creada **no lo heredó**: `free_trial: null`. Nunca se explicó.

`CRICKER_SPECIFIC` El trial de CRICKER no se porta. La lección sí: **el trial que anuncia el plan no necesariamente llega a la preapproval**; hay que verificarlo en el readback, no en la configuración.

---

# 7 · Errores históricos que NO deben repetirse

`HISTORICAL_FACT` Diecisiete filas, con las cinco columnas del encargo.

| `ERROR_HISTORICO` | `SINTOMA` | `CAUSA` | `ESTADO_EN_CRICKER` | `LECCION_PARA_CHACTIVO` |
|---|---|---|---|---|
| **`/preapproval_plan/undefined`** | 404 al leer el plan | Variable de entorno ausente + construcción de URL sin validación | Corregido el **diagnóstico**; sin fix de código | Fallar cerrado si falta un id crítico. **Nunca interpolar `undefined`** |
| **`400 Resource not found`** | `POST /preapproval` rechazado; 502 en la ruta | **Múltiple y no cerrado.** Probado para «plan de otra app»; abierto para producto/permiso | **`OPEN_PROBLEM` bloqueo central** | Verificar `application_id` **y** producto/permiso **antes** de intentar. Registrar el cuerpo crudo |
| **Plan de otra app** | El plan se lee pero no se puede usar | La creación está acotada a la app dueña del plan | `VERIFIED_LESSON` causa probada; corregida; el 400 siguió | **Un plan por aplicación.** Comprobar `application_id` en el readback |
| **App / product / scope no certificados** | 403, 404, 401, `unauthorized_client_id` | La app no tiene habilitado lo que se intenta | **`OPEN_PROBLEM` no certificado** | Confirmar producto y scope **antes** de escribir código. No es un problema de código |
| **Credenciales de contexto incorrecto** | Una credencial válida no puede leer una aplicación | Cada token está atado a una cuenta y app; no hay API para listar apps | **`OPEN_PROBLEM` el par correcto nunca se consolidó** | `GET /users/me` + `GET /applications/{id}` **al guardar** credenciales, no al usarlas |
| **Comprador de prueba problemático** | `PAYER_EMAIL_REQUIRED`, `403 PA_UNAUTHORIZED_RESULT_FROM_POLICIES`, 405, 404 | El pagador no era un test user confirmado; los endpoints de búsqueda no permiten inventariar | Parcial: seam de QA funcionó; **el pago no** | En producción, el email del pagador **sólo** de la sesión. **No inventar emails** |
| **Email de comprador no recuperable** | `POST /users/test` → 201 **sin `email`** | El proveedor no devuelve el email en la creación; sólo el panel lo muestra | `VERIFIED_LESSON` dos casos; sin fix | **No prometer compradores de prueba programáticos con email.** Planificar el paso manual |
| **Tokenización / CVV** | `card_token_id is required`; `Card … generated without cvv validation`; `CC_VAL_433` | (1) Sin token no hay preapproval con plan. (2) Con `security_code.mode=optional` el SDK acuña el token **sin CVV**. (3) `CC_VAL_433` **sin causa establecida** | (1) y (2) causa **probada**; (3) **`OPEN_PROBLEM` sin explicar** | Tokenizar en el cliente; el servidor sólo acepta `card_token_id`. **No confiar en la validación del SDK**; resolver `security_code.mode` por BIN |
| **Webhook nunca recibido** | Ninguna notificación en ningún entorno | `notification_url` no configurada; registro del webhook no documentado | **`OPEN_PROBLEM` nunca** | Un webhook no invocado no se distingue de uno inexistente. **Verificar la entrega real antes de declarar la integración lista** |
| **`notification_url` no confirmada** | No aparece en el código; depende del panel | Configuración fuera del repositorio | **`OPEN_PROBLEM` `NOT_DOCUMENTED`** | La URL de notificación es **parte del diseño**, no un paso de operaciones posterior |
| **Observabilidad insuficiente** | `ExceedsBillingLimitError`; `provider_failure` no visible | Límite del plan de Vercel; sink que sólo emite en estado crítico | **`OPEN_PROBLEM` «abierta e irrecuperable»** | **No depender de request-logs.** Persistir `requestId`, etapa, HTTP, provider code, timestamps |
| **Credenciales Production usadas en Preview** | Token `APP_USR-` y Public Key `APP_USR-` en Preview | Práctica operativa; se clasificó el entorno por el prefijo | **`OPEN_PROBLEM` riesgo declarado «Alto»** | **Variables por ambiente, sin excepción.** Preview no toca credenciales de producción salvo gate extraordinario explícito |
| **Diagnóstico por prefijo** | Se creía que `APP_USR-` = producción y que el token identificaba la app | Inferencia por formato | **Retractado** | **No inferir entorno, cuenta ni app por la forma de un token.** Sólo por API |
| **`pending` sin resume path** | Reintentar devuelve `409 ALREADY_IN_PROGRESS` | Anti-duplicado sin expiración ni reconciliación | **`OPEN_PROBLEM`** | Diseñar la salida del `pending` desde el primer día |
| **`canceled` vs `cancelled`** | Una cancelación no quita Pro | El mapa sólo conocía una forma | **`OPEN_PROBLEM` fallo silencioso** | Normalizar ambas formas **y probar la cancelación real** |
| **Secretos / env dispersos** | `.env`, `.env.local`, `.env.qa`, `.env.vercel` con claves en texto plano | Práctica operativa; «no versionado = seguro» | **`OPEN_PROBLEM`** | Secretos **sólo** en el gestor del proveedor. Ficheros locales cifrados. Rotación documentada |
| **Logs efímeros** | El diagnóstico se pierde al terminar la invocación | Dependencia de la retención del hosting | **`OPEN_PROBLEM`** | Registro de diagnóstico **persistente** en almacenamiento propio |

## 7.1 Errores de método (los más caros)

`VERIFIED_LESSON` La clase L del corpus es «diagnóstico equivocado». Las cuatro que más costaron no fueron técnicas:

| Error de método | Lección |
|---|---|
| **Leer un 403 como «no hay datos»** | Un 403 es una **negativa**, no una ausencia. Distinguir 403 / 404 / 200-vacío |
| **Interpretar el 502 público** | Es un contrato opaco deliberado. La causa está en el log interno o en el readback del proveedor |
| **Afirmar «no se creó nada»** | En dos casos **sí** se creó y el proveedor lo canceló a los 224–560 ms. Releer el proveedor antes de afirmar ausencia |
| **Generalizar desde un caso** | `CC_VAL_433` parecía implicar siempre `cc_rejected_card_disabled`; el mismo wrapper llevó `cc_rejected_high_risk`. No mapear códigos opacos |

`OPEN_PROBLEM` Y el más humillante: **el importe de validación no es el precio.** Un `regular_payment` de **950 CLP** apareció en un intento rechazado, sin relación con el plan de 7.990 CLP ni con prorrata documentada. Nunca se explicó.

---

# 8 · Fixes verificados

`HISTORICAL_FACT` Seis. Para cada uno: qué se verificó, qué no, y si sirve para Chactivo.

> **Advertencia de lectura:** ninguno de los seis cierra el flujo completo. **Nunca presentar un fix parcial como solución absoluta.**

## 8.1 Fetcher autoritativo (MP-M1)

| | |
|---|---|
| **`WHAT_WAS_VERIFIED`** | Que un `payment` o `authorized_payment` **no trae estado de suscripción**, y hay que resolver el `preapproval_id` con un fetch. Revertir el cambio hace fallar 3 tests; 111/111 en verde |
| **`WHAT_WAS_NOT_VERIFIED`** | Nunca contra el proveedor real. Sólo fixturas |
| **`REUSABLE_FOR_CHACTIVO`** | **Sí, íntegro.** Es arquitectura, no implementación. Cualquier pasarela con notificaciones «delgadas» exige este paso |

## 8.2 Verificación de firma (MP-M2 / MP-M2A.1)

| | |
|---|---|
| **`WHAT_WAS_VERIFIED`** | HMAC-SHA256 sobre el manifiesto, comparación en tiempo constante, fail-closed. 78 tests; mutar el separador rompe 21 |
| **`WHAT_WAS_NOT_VERIFIED`** | **Contra una entrega real.** Y la procedencia de `data.id` quedó en «alta confianza documental» |
| **`REUSABLE_FOR_CHACTIVO`** | **Sí, el diseño.** Al implementarlo, **capturar una entrega real primero** y verificar el manifiesto contra ella |

## 8.3 Endpoint + idempotencia (MP-M2B)

| | |
|---|---|
| **`WHAT_WAS_VERIFIED`** | Contrato HTTP completo (200/401/400/503/500/405), clave determinista, reclamo atómico. 65 tests; 276 en la suite |
| **`WHAT_WAS_NOT_VERIFIED`** | **Nunca visto con Mercado Pago real** |
| **`REUSABLE_FOR_CHACTIVO`** | **Sí, el contrato.** Es la forma correcta: 200 a lo no aplicable para evitar reintentos infinitos, 503 sólo a transitorios |

## 8.4 Plan bajo la aplicación correcta (MP-M3D.19)

| | |
|---|---|
| **`WHAT_WAS_VERIFIED`** | Crear el plan con la app correcta devuelve **201** y se relee **10/10** |
| **`WHAT_WAS_NOT_VERIFIED`** | **Que desbloquee la preapproval** — no la desbloqueó. El `400` persistió |
| **`REUSABLE_FOR_CHACTIVO`** | **Sí, el principio:** un plan por aplicación. **No** como solución al bloqueo |

## 8.5 Causa del CVV (MP-M3D.9)

| | |
|---|---|
| **`WHAT_WAS_VERIFIED`** | Con `security_code.mode = optional`, el SDK **omite el CVV** del token. Probado por análisis estático con offsets concretos, harness 13/13 y 591 tests |
| **`WHAT_WAS_NOT_VERIFIED`** | **No existe fix aplicado.** No hay corrección documentada del SDK |
| **`REUSABLE_FOR_CHACTIVO`** | **Sí, la advertencia:** no asumir que el SDK valida el CVV. Resolver el modo por BIN con la Public Key propia; preferir instrumentos `mandatory` |

## 8.6 Reparación del contexto del plan en almacén seguro (MP-M3D.20G)

| | |
|---|---|
| **`WHAT_WAS_VERIFIED`** | El re-cifrado del par correcto en el almacén se verificó con readback del proveedor |
| **`WHAT_WAS_NOT_VERIFIED`** | Que el almacén completo quedara correcto: seguía conteniendo el par de la **cuenta compradora**, no del vendedor |
| **`REUSABLE_FOR_CHACTIVO`** | **Sí, el patrón:** guardar junto al par el `user_id` y `application_id` **esperados**, y verificarlos con `/users/me` al guardar |

---

# 9 · Lo que CRICKER nunca demostró

```
DO_NOT_ASSUME_CRICKER_WAS_PAYMENT_COMPLETE
```

`NOT_VERIFIED` **Sección crítica.** Existe para que nadie diga en el futuro «esto ya funcionaba en Cricker».

| Afirmación | Realidad documentada |
|---|---|
| **¿Hubo un cobro exitoso?** | **NO.** Ningún documento registra un pago aprobado. La auditoría de base dice literalmente: «no existe ninguna capacidad de cobro en CRIPQER hoy» |
| **¿Se activó Pro/Premium E2E por Mercado Pago?** | **NO.** Medición independiente: **14 cuentas reales, 14 Free, 0 Premium** |
| **¿Se recibió un webhook real?** | **NO.** Ninguno documentado en ningún entorno |
| **¿Se verificó una firma contra una entrega real?** | **NO.** Sólo contra el spec del SDK y fixturas |
| **¿Se puede inferir la configuración del panel sólo desde Markdown?** | **NO.** App, producto, scope, credenciales de prueba y `notification_url` dependen de un panel que los Markdown no capturan. El último documento es del 2026-10-23 |
| **¿Quedó verificada la Production final?** | **NO.** Los endpoints respondían **404 en producción**; el código nunca se promovió. «Nada desplegado en producción» |
| **¿Se certificó la suite de pruebas completa?** | **NO.** Los recuentos son **autodeclarados**; el corpus registra que varios `.selfcheck.ts` no los ejecuta ningún runner |

## 9.1 La frase prohibida

> **«Esto ya funcionaba en Cricker»** — no es cierto para nada relacionado con cobrar.

Lo que **sí** funcionaba en CRICKER:

- el fetcher autoritativo (por tests);
- el verificador de firma (por tests);
- el endpoint con idempotencia (por tests);
- el entitlement que no se contamina (por diseño y por medición);
- el redirect que nunca concedió nada (por auditoría).

Lo que **nunca** funcionó: cobrar.

---

# 10 · Blockers históricos abiertos

`OPEN_PROBLEM` Los ocho. **Ninguno estaba resuelto al cierre de la recuperación.**

```
DO_NOT_COPY_AS_SOLVED
```

| # | Blocker | Estado real |
|---|---|---|
| 1 | `POST /preapproval → 400 Resource not found` | **Abierto.** Sospechoso principal: producto/permiso de la app. Sin confirmar |
| 2 | Contexto de credenciales | **Abierto.** El almacén contenía el par de la **cuenta compradora**, no del vendedor |
| 3 | App / product / scope | **Abierto.** La app objetivo era `sandbox_mode: true`, `certification_status: not_certified` |
| 4 | Comprador de prueba | **Abierto.** Email no recuperable por API; alta manual |
| 5 | Credenciales de prueba del panel | **Abierto.** Fallo `DXT40-MV8Q0D85` en **tres** intentos manuales. Clasificado como fallo del proveedor, no del proyecto |
| 6 | `notification_url` / webhook | **Abierto.** URL no registrada; webhook nunca recibido |
| 7 | Endpoints no desplegados | **Abierto.** 404 en producción |
| 8 | Observabilidad limitada | **Abierto.** Logs bloqueados por límite de plan |

## 10.1 Lo que estos bloqueos enseñan

`VERIFIED_LESSON` Los ocho tienen algo en común que no es técnico: **ninguno se resolvió escribiendo más código.** El código estaba completo para el camino feliz. Lo que faltaba era **contexto de proveedor correcto** — app, producto, plan, credencial, comprador — y despliegue.

**No es un problema de programación. Es un problema de configuración y certificación del proveedor.** Cualquier plan de Chactivo que empiece escribiendo la integración y deje la configuración «para después» repetirá el mismo muro.

---

# 11 · Seguridad

`FUTURE_CHACTIVO_DECISION` Reglas obligatorias cuando llegue el momento.

## 11.1 Secretos

- **Nunca en Markdown.** Ni en documentos, ni en informes, ni en capturas.
- **Nunca en logs.** Ni completos ni parciales con longitud suficiente para reconstruirlos.
- **Nunca en prompts o chats.** `HISTORICAL_FACT` En CRICKER ocurrió: un bloque de test-user «se pegó en claro en el chat».
- **Nunca en el cliente.** Un access token en el bundle del navegador es una fuga, no una configuración.
- Entrada oculta al escribirlos, nunca texto plano en una terminal registrada.

## 11.2 Datos de tarjeta

- **Jamás guardar CVV.** Ni siquiera cifrado: guardarlo es un incumplimiento, no un riesgo.
- **No guardar PAN completo.**
- Referenciar un instrumento por **marca + últimos 4**.
- `HISTORICAL_FACT` En CRICKER se pegaron PAN y CVV **de instrumentos de prueba** en cuatro entregables. No eran secretos — son instrumentos publicados — pero no deben vivir en documentos que se comparten.

## 11.3 Separación de claves

| Clave | Dónde vive | Para qué |
|---|---|---|
| **Public key** | Cliente | Tokenizar |
| **Access token** | Sólo servidor | Llamar a la API |
| **Webhook secret** | Sólo servidor | Verificar firmas |

**Rotación** documentada y ejecutable. `HISTORICAL_FACT` En CRICKER la rotación es `NOT_DOCUMENTED`.

## 11.4 Variables por ambiente

- Cada ambiente con **su** juego de credenciales.
- **Preview no usa credenciales de Production** salvo gate extraordinario explícito. `HISTORICAL_FACT` En CRICKER sí las usó y quedó marcado como riesgo «Alto».
- Si alguna vez hace falta una excepción, es un **gate**, no una costumbre.

## 11.5 Controles no negociables

| Control | Regla |
|---|---|
| **Webhook fail-closed** | Firma verificada antes de cualquier mutación |
| **Entitlement backend-only** | La UI consulta; no decide |
| **Idempotencia** | Un evento no acredita dos veces |
| **Replay protection** | Tolerancia temporal + deduplicación |
| **Errores sanitizados** | El cliente nunca ve el error crudo del proveedor |
| **Silencio en el rechazo** | El 401 no explica por qué |

`VERIFIED_LESSON` La justificación más contundente viene del corpus de CRICKER: **un webhook sin verificación de firma sería una vía para conceder Pro con un POST fabricado.**

---

# 12 · Variables futuras conceptuales

`FUTURE_CHACTIVO_DECISION` **Sólo nombres. Jamás valores.**

| Nombre conceptual | Qué guarda | Dónde vive |
|---|---|---|
| `MERCADOPAGO_ACCESS_TOKEN` | Credencial de servidor para la API | Sólo servidor |
| `MERCADOPAGO_PUBLIC_KEY` | Credencial pública para tokenizar | Cliente |
| `MERCADOPAGO_WEBHOOK_SECRET` | Secreto de verificación de firma | Sólo servidor |
| `MERCADOPAGO_PLAN_ID` | Identificador del plan remoto | Sólo servidor |

Además, si el diseño lo exige: client id / client secret (OAuth) y una base URL del API.

**Aclaraciones obligatorias:**

- **Los nombres exactos pueden cambiar.** Se definen cuando se diseñe la integración de Chactivo; los de arriba son categorías, no un contrato.
- **No copiar los nombres de CRICKER.** Su esquema creció por acumulación — variables de prueba, de QA, de seam, de app paralela — y arrastra duplicados que confunden.
- **No copiar IDs ni valores de CRICKER**, de ninguna clase.

`FUTURE_CHACTIVO_DECISION` Regla de diseño heredable: **que el arranque falle si falta una variable crítica**. Un servicio que arranca sin plan id y construye `/preapproval_plan/undefined` es peor que uno que no arranca.

---

# 13 · Ambientes

`FUTURE_CHACTIVO_DECISION` Cuatro ambientes, separados.

| Ambiente | Propósito | Qué credenciales |
|---|---|---|
| **LOCAL** | Desarrollo | Nunca las de producción |
| **QA** | Pruebas controladas con compradores de prueba | Credenciales de prueba o de cuenta de prueba |
| **PREVIEW** | Validación previa al público | Las de QA; **nunca** las de producción sin gate |
| **PRODUCTION** | Dinero real | Sólo producción, sólo servidor |

## 13.1 Validación independiente

`VERIFIED_LESSON` **Nunca asumir que un token define por sí mismo el ambiente.** Hay que validar por separado:

| Eje | Cómo se valida |
|---|---|
| **App** | `GET /applications/{id}` |
| **Account / site** | `GET /users/me` + `site_id` |
| **Producto** | Estado real en el panel del proveedor |
| **Permisos** | Estado real en el panel del proveedor |
| **Vendedor** | `GET /users/me` de la cuenta receptora |
| **Comprador** | Identidad confirmada de la sesión |
| **Credenciales** | Identidad devuelta, no el prefijo |

`HISTORICAL_FACT` En CRICKER convivieron tokens `TEST-` y `APP_USR-`; el `APP_USR-` se usó en Preview y se creyó que probaba producción. No lo probaba. Lo concluyente fue siempre la identidad devuelta por `/users/me`.

## 13.2 No mezclar identidades

`HISTORICAL_FACT` El almacén de CRICKER terminó con el par de la **cuenta compradora** en la ranura del **vendedor**. Todas las llamadas usaban una identidad que no era la del negocio.

`FUTURE_CHACTIVO_DECISION` Guardar, junto a cada par, **la identidad esperada** (`user_id`, `application_id`) y verificarla **al guardar**, no al usar.

## 13.3 Sobre `sandbox_mode`

`HISTORICAL_FACT` El modo sandbox es un **flag de aplicación**, no de cuenta. Cambiar de aplicación no cambia de ambiente automáticamente.

---

# 14 · Checklist preimplementación de Chactivo

`FUTURE_CHACTIVO_DECISION` Antes de escribir código. **Ninguna casilla se marca por suposición.**

## 14.1 Producto y negocio

- [ ] Modelo comercial **decidido** por el owner.
- [ ] **Suscripción vs pago único** — decidido.
- [ ] Productos definidos.
- [ ] Precio definido.
- [ ] Moneda definida.
- [ ] Trial: ¿existe? ¿de cuánto?
- [ ] País / site.

## 14.2 Proveedor

- [ ] **App correcta** identificada y confirmada con `GET /applications/{id}`.
- [ ] **Permisos y producto** habilitados en esa app.
- [ ] **Vendedor** identificado (qué cuenta recibe el dinero).
- [ ] **Comprador de prueba** disponible — asumido como **manual**, no programático.
- [ ] Credenciales **por ambiente**, verificadas con `/users/me`.
- [ ] **Webhook** registrado en el panel.
- [ ] **Notification URL** configurada y confirmada.

## 14.3 Arquitectura

- [ ] **Ownership**: cómo se ata la suscripción a la identidad interna de Chactivo.
- [ ] **Billing schema** diseñado.
- [ ] **Entitlement schema** diseñado y separado del billing.
- [ ] **Idempotencia** diseñada (clave + reclamo atómico).
- [ ] **Cancelación**: vocabulario normalizado (`canceled`/`cancelled`).
- [ ] **Refunds** contemplados.
- [ ] **Chargebacks**, si aplican al site.
- [ ] **Expiración** y **renovación** definidas.
- [ ] Salida del estado **`pending`** diseñada.
- [ ] **Observabilidad** persistente, independiente de los logs del hosting.
- [ ] **Secretos**: gestor, rotación, separación por clave y por ambiente.
- [ ] **QA strategy**: con qué se prueba sin crear objetos facturables.

> `VERIFIED_LESSON` **Si alguna casilla de §14.2 está sin marcar, no se escribe código.** En CRICKER el código estaba terminado y aun así no funcionó, porque el contexto del proveedor no era el correcto.

---

# 15 · Gate futuro obligatorio

`FUTURE_CHACTIVO_DECISION` Se define el nombre del gate que debe ejecutarse **antes** de implementar pagos.

```
CHACTIVO_MERCADOPAGO_PREIMPLEMENTATION_ARCHITECTURE_FROM_CRICKER_LESSONS_R1
```

## 15.1 Inputs

1. **Este Markdown.**
2. **Documentación oficial vigente de Mercado Pago** — consultada en el momento, no una captura vieja.
3. **Arquitectura real vigente de Chactivo** — contrato de capacidades, modelo de identidad, capa de entitlement si existe.
4. **Modelo comercial aprobado por el owner** — sin esto, el resto es prematuro.

## 15.2 Outputs

| Output | Contenido |
|---|---|
| **Arquitectura** | Las cinco capas de §3, instanciadas en Chactivo |
| **Threat model** | Falsificación de webhook, replay, escalada de privilegio, fuga de secretos, manipulación de precio desde el cliente |
| **Flujo** | Los doce pasos de §4, con contratos reales |
| **State machine** | Vocabulario único para pago, suscripción, billing y entitlement. Incluye `canceled`/`cancelled` |
| **Environment matrix** | Qué credenciales en qué ambiente, y qué verificación prueba el ambiente |
| **Webhook contract** | Manifiesto de firma, tolerancia, idempotencia, tabla de respuestas HTTP |
| **Ownership model** | Cómo se ata una suscripción a una cuenta de Chactivo |
| **Idempotency contract** | Clave, alcance, comportamiento ante duplicado |
| **Entitlement contract** | Qué concede qué, y qué capa lo decide |
| **Rollout plan** | Preview → certificación → producción. **Nunca al revés** |

## 15.3 Condición de cierre

`VERIFIED_LESSON` El gate no se cierra con «el código está escrito». Se cierra con **una entrega real de webhook verificada** y **un camino de pago certificado en el ambiente de prueba del proveedor** — o con la aceptación explícita del owner de un alcance reducido.

En CRICKER el código se declaró terminado muchas veces. No cobró ninguna.

---

# 16 · `CRICKER_SPECIFIC / DO_NOT_PORT`

`CRICKER_SPECIFIC` **No heredar automáticamente.**

| Elemento | Por qué no se porta |
|---|---|
| **Precio** (7.990 CLP/mes) | Es el precio de otro producto en otro mercado |
| **Trial** (10 días) | Decisión comercial de CRICKER; además nunca llegó a la preapproval |
| **Plan IDs** | Pertenecen a aplicaciones ajenas |
| **App IDs** | Cuatro apps, ninguna de Chactivo |
| **Vendedor** (cuenta, `site_id` MLC) | Otra cuenta, otro país |
| **Comprador** | Otra cuenta; y su email no era recuperable |
| **Endpoints** (`/api/billing/mercadopago/...`) | Estructura de otro proyecto |
| **Producto Pro** / nombres de producto | «Pro», «Business» — nomenclatura de CRICKER |
| **Schema** (tablas, RPC, migraciones) | Otro Supabase |
| **Variables exactas** | Su esquema acumuló duplicados históricos |
| **Claves** | Ninguna clave de CRICKER es de Chactivo |
| **Estrategia comercial** | Modelo de monetización de otro producto |
| **Almacén DPAPI** | Mecanismo de Windows específico de su operación |
| **Jerarquía de entitlement** | Resuelve su legado, no el de Chactivo |
| **Código de webhook o de checkout** | Escrito para otra arquitectura y nunca ejercido contra el proveedor real |

**Qué SÍ se porta:** el **razonamiento** — por qué el precio va en el backend, por qué el plan necesita su app, por qué el comprador de prueba es manual. Y las **advertencias**.

---

# 17 · Knowledge map

## 17.1 Fuentes forenses profundas

| Documento | Ruta | Qué contiene |
|---|---|---|
| **`CRICKER_MERCADOPAGO_MASTER_KNOWLEDGE_R1.md`** | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\generador de QR\CRICKER_MERCADOPAGO_MASTER_KNOWLEDGE_R1.md` | Dossier completo: 20 secciones, base de conocimiento de 44 errores en 12 clases, cronología de 56 etapas en 6 eras, arquitecturas históricas, flujo documentado, seguridad, playbook y mapa de conocimiento |
| **`CRICKER_MERCADOPAGO_SOURCE_INDEX_R1.md`** | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\generador de QR\CRICKER_MERCADOPAGO_SOURCE_INDEX_R1.md` | Índice de fuentes: 232 archivos con ruta, fecha, tema, relevancia, etapa, estado y confianza; grupos de duplicados; comandos de verificación |

## 17.2 Cómo se relacionan

| Documento | Papel |
|---|---|
| **Este Markdown** | **Manual operativo resumido de Chactivo.** Es lo que se lee primero, y lo único si sólo hay tiempo para una cosa |
| **`MASTER_KNOWLEDGE_R1`** | **Evidencia forense profunda.** Cuando este documento dice «hubo un 400 con cuatro causas posibles», el maestro tiene los `requestId`, los cuerpos y la cronología de cada intento |
| **`SOURCE_INDEX_R1`** | **Trazabilidad.** De qué documento salió cada afirmación, y si existen copias divergentes |

**Regla de uso:** este documento para decidir; el maestro para verificar; el índice para rastrear.

## 17.3 Vigencia

`HISTORICAL_FACT` Los tres documentos son del **2026-10-28**. El último documento del corpus de CRICKER es del **2026-10-23**. Todo lo que se afirme sobre «el estado actual del panel de Mercado Pago» está congelado en esa fecha y **puede haber cambiado**.

`FUTURE_CHACTIVO_DECISION` En el gate de §15, la documentación del proveedor se consulta **de nuevo**. Nunca se hereda de este documento.

---

# Anexo · Resumen ejecutivo

Si en seis meses alguien lee sólo esta página:

1. **Chactivo no tiene Mercado Pago.** Ni integrado, ni planificado para el lanzamiento público. Esto es una referencia.
2. **CRICKER intentó cobrar durante 56 etapas documentadas y no cobró.** Nunca hubo un pago aprobado; 14 cuentas, 14 Free, 0 Premium.
3. **Lo que sí funcionó y hay que heredar:** el fetch autoritativo, la firma fail-closed, la idempotencia, la separación billing/entitlement y el redirect que jamás concede nada.
4. **Lo que nunca se resolvió:** el `400 Resource not found`, el contexto de credenciales, el webhook real, la observabilidad y la certificación de la app. **Ninguno se resuelve escribiendo más código.**
5. **El error más caro fue de método, no de programación:** diagnosticar por el síntoma, por el prefijo del token, o por un 403 leído como ausencia.
6. **Antes de la primera línea:** el gate `CHACTIVO_MERCADOPAGO_PREIMPLEMENTATION_ARCHITECTURE_FROM_CRICKER_LESSONS_R1`, con el checklist de §14 marcado.
7. **No copiar el código de CRICKER.** Está completo y no cobra.

---

**FIN DEL DOCUMENTO**

`MERCADOPAGO_NOT_IMPLEMENTED_IN_CHACTIVO` · `FUTURE_PAYMENT_REFERENCE_ONLY`
Sin código, sin SQL, sin Supabase, sin Production, sin configuración del proveedor, sin secretos, sin variables de entorno creadas.
