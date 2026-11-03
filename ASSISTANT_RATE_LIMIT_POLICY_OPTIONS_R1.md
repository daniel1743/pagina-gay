# CHACTIVO V2 — AGENTE 3
## ASSISTANT RATE LIMIT — POLICY OPTIONS (R1)

**Estado:** `DESIGN_ONLY`. Tres perfiles, **ninguno aprobado**, ninguna cifra convertida en decisión.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Depende de:** `ASSISTANT_TURN_RATE_STORE_DECISION_R1.md` (forma del mecanismo).
**No decide:** el perfil (§8), el sujeto (§6) ni la cifra final.

---

# 1 · Por qué hay dos límites y no uno

Se confunden constantemente porque ambos producen un 429. **No son lo mismo y no pueden compartir estado.**

| | **TURN LIMIT** | **RATE LIMIT** |
|---|---|---|
| **Qué protege** | El **coste del producto**: cuánto puede consumir gratis una persona. | La **capacidad del sistema**: cuántas peticiones por unidad de tiempo. |
| **Qué cuenta** | Turnos **respondidos**. | Peticiones que **llegan**, incluidas las rechazadas. |
| **Horizonte** | Largo (un día, una semana). | Corto (un minuto, una hora). |
| **A quién le importa** | Producto y negocio. | Ingeniería y factura. |
| **Estado wire** | `turn_limit` + `AssistantTurnLimit {remaining, limit, resetAt}` — **existe**. | **No existe** (gap C-1). `retryAfterSeconds` tampoco. |
| **Se puede activar hoy** | Sí, en cuanto haya store y cifra. | **No.** Requiere `DEC-CONTRACT-01`. |
| **Al agotarse** | El usuario ha usado lo suyo; el CTA a cuenta es honesto. | El usuario puede no haber usado casi nada; el CTA a cuenta **no** es honesto. |

**Consecuencia de diseño:** un perfil puede tener turn limit y **no** tener rate limit. Es la configuración más simple y la única activable sin tocar contrato.

**Consecuencia de honestidad:** llamar `turn_limit` a un rechazo por ventana **miente** sobre el motivo. Está descartado por la especificación de conformidad (§5, C-1) y no se reabre aquí.

---

# 2 · Los tres perfiles

Los números son **ilustrativos de la forma**, no una propuesta de valor. El owner elige la *forma* y puede mover cualquier cifra.

## 2.1 · TURN LIMIT — presupuesto de producto

Sujeto: la persona (cómo se derive, §6). Ventana: 24 h móviles.

| | **A · CONSERVADOR** | **B · BALANCEADO** | **C · AMPLIO** |
|---|---|---|---|
| Turnos por sujeto / 24 h | **4** | **10** | **20** |
| Tope blando por conversación (UI) | 4 | 4 | 6 |
| Conversaciones útiles al día | 1 | 2–3 | 3–5 |
| Reset | Visual únicamente | Visual únicamente | Visual únicamente |
| Estado al agotar | `turn_limit` + CTA `create_account` | `turn_limit` + CTA | `turn_limit` + CTA |
| `resetAt` | Sí, calculado en servidor | Sí | Sí |
| Degradación a KB sin CTA | **No** | No | No (opción D-6 aparte) |

**Lectura de cada perfil**

- **A encaja con el producto tal como está hoy**: la UI ya muestra 4 turnos por conversación. El asistente responde «lo que cabría en un chip y tres dudas» y luego convierte a cuenta. Máxima conversión, mínima utilidad.
- **B es el punto medio**: permite una conversación real sin que el coste por visitante crezca. Duplica el presupuesto de A.
- **C se comporta casi como un asistente sin límite** para el visitante curioso. Su coste está acotado pero multiplica por cinco el de A.

## 2.2 · RATE LIMIT — capacidad

**Requisito común: `DEC-CONTRACT-01`. Sin él, esta mitad del perfil no se activa.**

Dos horizontes obligatorios (uno solo deja pasar un ataque que se adapte al horizonte):

| | **A · CONSERVADOR** | **B · BALANCEADO** | **C · AMPLIO** |
|---|---|---|---|
| Corto: peticiones / minuto | **6** | **12** | **30** |
| Largo: peticiones / hora | **40** | **120** | **400** |
| Ventana | Fija, 60 s y 3600 s | Fija | Fija |
| Ráfaga permitida | 3 en 10 s | 6 en 10 s | 15 en 10 s |
| Estado al agotar | `rate_limited` + `retryAfterSeconds` | Ídem | Ídem |
| `Retry-After` (cabecera) | Sí, coherente con el cuerpo | Sí | Sí |
| Techo por IP (red compartida) | 8 × el del sujeto | 10 × | 10 × |

**La última fila importa.** Si el sujeto es la IP, ese multiplicador no existe. Si el sujeto es otra cosa, el techo por IP evita que una sola red (oficina, móvil, residencia) consuma toda la capacidad disponible.

## 2.3 · Qué perfil es activable en cada momento

| Perfil | ¿Activación hoy? |
|---|---|
| Turn limit de cualquier perfil | Sí, con store + `DEC-TURN-01` |
| Rate limit de cualquier perfil | **No**: falta `DEC-CONTRACT-01` |
| Perfil sólo-turnos (A/B/C sin la columna de §2.2) | Sí |

Esto no es un tecnicismo: significa que **se puede abrir el asistente con un presupuesto de turnos y sin ventana de tasa**, y que esa decisión es reversible y barata. La ventana de tasa es la parte que cuesta (estado nuevo en el contrato, UI, conformidad, pruebas).

---

# 3 · Comportamiento al alcanzar el límite

| Situación | Comportamiento propuesto | Wire | Por qué |
|---|---|---|---|
| Turnos agotados | Mensaje corto + CTA a crear cuenta | `turn_limit` 429 | El usuario ha consumido lo suyo; ofrecer cuenta es una respuesta, no una excusa. |
| Ventana agotada | Mensaje distinto + cuándo reintentar | `rate_limited` 429 (**C-1**) | El usuario quizá no ha consumido nada; ofrecerle cuenta sería una mentira. |
| Ambos | El **turn limit gana** | `turn_limit` | Es más informativo para el usuario y más estable. Evita decir «espera 40 segundos» a quien ya no tiene turnos. |
| Proveedor caído | `failure / provider_unavailable` | — | No es un límite. |

**Reglas transversales al agotar:**

- **Nunca** degradar a una respuesta de KB haciéndola pasar por normal: oculta el motivo y rompe la expectativa.
- El hilo visual se conserva. La UI no borra la conversación.
- `resetAt` nunca se inventa: si no hay reinicio decidido, es `null` (el contrato ya lo permite).
- `retryAfterSeconds` sólo puede existir si existe `rate_limited`; hoy no hay campo donde ponerlo.

---

# 4 · Reset

| Pregunta | Estado |
|---|---|
| ¿El botón «nueva conversación» devuelve cupo? | **No.** `ASSISTANT_RESET_SCOPE = 'visual_only'`. Reinicia el hilo, no el contador. |
| ¿El cliente puede enviar una señal de reset? | No hay ninguna en el protocolo, y no debe haberla. |
| ¿Puede el servidor conceder un reset? | No en estos perfiles. Un reset concedido por el servidor convierte el límite en un botón de evasión. |
| ¿Qué ve la UI tras el reset? | El mismo `remaining`. Si dice «te quedan 4» justo después de reiniciar, la UI miente y el servidor tiene razón. |
| ¿Con los tres perfiles? | Igual. Es una propiedad del contrato, no del perfil. |

**Consecuencia de UX que hay que asumir:** el usuario que reinicia la conversación esperando más turnos se llevará un `turn_limit`. Es correcto y es incómodo. Mitigación honesta: mostrar el saldo de la ventana en la UI, no el de la conversación.

---

# 5 · Visitantes anónimos y usuarios futuros

| Público | Perfil aplicable | Nota |
|---|---|---|
| **Visitante anónimo (hoy)** | El perfil completo, con el cupo **más bajo** de los tres | Es el público del landing: si no puede preguntar, el asistente no sirve para lo que se construyó. |
| **Usuario con cuenta (futuro)** | Mismo perfil o uno superior | No existe autenticación en la ruta hoy. Introducirla exige decidir cómo se identifica al sujeto (§6) y qué pasa con lo ya consumido como anónimo. |
| **Transición anónimo → cuenta** | **No se hereda ni se devuelve nada** | El turno consumido como anónimo sigue consumido. Devolverlo sería un incentivo perverso (crear cuenta para resetear) y una vía de evasión. |
| **Cuenta compartida / sesión robada** | Fuera del alcance de este gate | Requiere autenticación real, que no existe en el endpoint. |

**Pregunta abierta que el perfiles no resuelve:** ¿el mismo navegador que crea cuenta arrastra su cupo anónimo o empieza de cero? Las dos opciones son defendibles; ninguna está decidida. Se anota en `NEXT_OWNER_DECISIONS_REQUIRED` sólo si el owner abre cuentas durante la vida del asistente.

---

# 6 · ¿Basta con limitar por IP?

**No.** Y conviene decirlo con precisión, porque «IP» parece la opción sencilla y es la que produce los peores fallos.

## 6.1 · Los cuatro problemas

1. **Falsea el producto (T-16).** Una oficina, un móvil con CGNAT, una residencia o una universidad comparten IP. Un solo usuario activo puede agotar el cupo de decenas de personas que nunca han usado el asistente. El perjudicado no puede hacer nada para arreglarlo.
2. **Se evade trivialmente (T-15).** Rotar de red —o de cabecera, si se confía en `X-Forwarded-For`— devuelve cupo. La única cabecera de IP que se puede creer es la que añade la plataforma, y sólo si se configura para que no se pueda falsificar.
3. **Es dato personal.** La IP identifica a una persona en muchos casos. Como clave de un contador, obliga a las decisiones de retención `DEC-PRIV-02` y `DEC-PRIV-03`, y a un plazo. Un hash pseudoanonimiza, no anonimiza.
4. **No distingue intención.** Diez peticiones de una persona curiosa y diez de un script son idénticas para una IP.

## 6.2 · Alternativas de sujeto compuesto (sin decidir)

Se presentan como formas; **ninguna se elige aquí**.

| | **S1 · IP** | **S2 · Sesión firmada + IP como señal** | **S3 · Cuenta** | **S4 · Sesión + prueba de esfuerzo** |
|---|---|---|---|---|
| Cómo funciona | La IP que añade la plataforma | Cookie opaca firmada por el servidor; IP sólo para elevar el umbral ante abuso | El id de cuenta | Cookie + desafío en el primer uso de la ventana |
| Evasión | Trivial (rotar red) | Media (borrar cookie ⇒ sujeto nuevo) | Baja | Baja |
| Daño por NAT | **Alto** | Bajo | Ninguno | Bajo |
| Datos personales | **Sí** | No, si la cookie no contiene identidad | Sí (cuenta) | No, si la cookie no contiene identidad |
| Estado adicional | Ninguno | Cookie + consentimiento | Autenticación | Cookie + emisor de desafíos |
| Funciona hoy | Sí | Requiere decidir cookie y su aviso | **No**: no hay auth en la ruta | No |

**La combinación que mejor equilibra** es S2 con S1 **como techo secundario**: la sesión fija el cupo del producto; la IP sólo limita el volumen anómalo con un techo mucho más alto. Nunca la IP sola.

**Riesgo específico de S2 que hay que asumir:** borrar la cookie reinicia el cupo. No hay forma razonable de impedirlo sin identificar a la persona. Un cupo por sesión es un límite de *fricción*, no de *identidad*: sube el coste de abusar, no lo elimina. Si el owner necesita un límite que no se reinicie, la respuesta es cuenta (S3), con todo lo que implica.

---

# 7 · Evaluación: UX, abuso y coste

| | **A · CONSERVADOR** | **B · BALANCEADO** | **C · AMPLIO** |
|---|---|---|---|
| **UX — visitante legítimo** | Encuentro corto; puede sentirse roto si hace dos preguntas seguidas | Cubre una conversación de descubrimiento | Se siente sin límite |
| **UX — falso positivo por red compartida** | **Alto** | Medio | Bajo |
| **Abuso — coste por atacante** | Acotado a 4 turnos por sujeto | Acotado a 10 | Acotado a 20 |
| **Abuso — ráfaga** | Sólo contenida si hay rate limit; sin él, nada | Ídem | Ídem |
| **Coste del proveedor** | Mínimo | Bajo | Medio |
| **Coste de soporte** | Alto: usuarios que creen que falla | Bajo | Bajo |
| **Conversión comercial** | Alta (el CTA aparece pronto) | Media | Baja |
| **Riesgo de parecer roto** | Alto | Bajo | Muy bajo |

## 7.1 · Cálculo de coste, para que la cifra no sea una intuición

Con ~1.700 tokens de entrada y ~20 de salida por pregunta, un modelo de la clase más pequeña cuesta del orden de **$0,0002 por pregunta** (aritmética completa en `ASSISTANT_PROVIDER_SELECTION_DECISION_R1.md` §4).

| Perfil | 1.000 personas/día agotando cupo | Coste diario aproximado | Coste mensual aproximado |
|---|---|---|---|
| A (4) | 4.000 preguntas | ~$0,7 | ~$21 |
| B (10) | 10.000 preguntas | ~$1,8 | ~$54 |
| C (20) | 20.000 preguntas | ~$3,6 | ~$108 |

**Lectura honesta:** a este precio, el límite de turnos **no protege el coste del proveedor**; lo protege de un abuso automatizado y de un crecimiento sin techo. Si el propietario está eligiendo el perfil pensando en la factura, está mirando el criterio equivocado. El límite es una decisión de **producto y de riesgo**, no de presupuesto.

## 7.2 · La asimetría que decide

Un límite demasiado bajo se **ve** (usuarios que dicen que el asistente no funciona) y no se puede arreglar sin desplegar. Un límite demasiado alto no se ve y se corrige en el siguiente perfil. Por eso, si hay que empezar con una cifra provisional, la carga de la prueba está en el perfil bajo, no en el alto — salvo que el owner prefiera lo contrario por conversión.

---

# 8 · Lo que el owner decide (no este documento)

| ID | Qué | Opciones |
|---|---|---|
| `DEC-TURN-01` | Turnos por sujeto y ventana | 4 / 10 / 20 (o cualquier otra) |
| `DEC-RATE-02/03` | Ventana y cupo de tasa | Sólo si se adopta rate limit |
| `DEC-RATE-04` | Comportamiento al agotar | `turn_limit` + CTA (turnos); `rate_limited` (tasa) |
| `DEC-RATE-05` | Reset | Visual únicamente (recomendado; ya es el contrato) |
| `DEC-RATE-06` | Anónimos | Pueden preguntar con cupo propio (recomendado) |
| `DEC-RATE-01` ∪ `DEC-TURN-02` | Sujeto | S1 / S2 / S3 / S4 — §6 |
| `DEC-CONTRACT-01` | `rate_limited` | Sin él, toda la columna de tasa es inactivable |

---

# 9 · Veredicto

`ASSISTANT_RATE_LIMIT_POLICY_OPTIONS_READY`

Tres perfiles completos, ninguno aprobado. La mitad de tasa de los tres está **bloqueada por `DEC-CONTRACT-01`** y se declara así en cada tabla. El límite por IP se evalúa y se rechaza como sujeto único.

Sin código, sin cifras aprobadas, sin store elegido, sin contrato modificado, sin deploy.
