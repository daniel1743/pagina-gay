# V2_LEGAL_OWNER_DECISIONS_APPLIED_R1

**Gate:** `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `OWNER_DECISION_APPLIED` — cero SQL, cero mutación de backend, cero Production, cero deploy, cero publicación de textos legales
**Fecha:** 2026-10-29
**Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Base:** los siete entregables de `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`

```
OWNER_DECISIONS_PENDING = 0
OWNER_DATA_PENDING      = 3      (OI-01, OI-02, OI-03)
LEGAL_TEXT_PUBLISHED    = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
SQL_EXECUTED            = NO
PRODUCTION_CHANGED      = NO
DEPLOY                  = NO

PRODUCT_POLICY_APPROVED != LEGAL_LANGUAGE_FINAL
```

> **Enmienda aditiva — 2026-10-29 (posterior a este gate).** El owner resolvió
> **`D-LEG-05 = B`** (confirmación de menor: `owner`/`admin`, con separación de
> funciones; efecto = cierre + borrado, sin ventana; `legal_hold` prevalece sólo
> donde sea estrictamente necesario). Se añade como **octava** decisión aplicada en
> §A.8, sin reescribir las siete originales ni el recuento histórico de §0/§G.
> Registro completo: `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`.
> `D-MOD-01..07` y `D-LEG-04` **no se reabren**.

---

## §0. Qué se aplicó y dónde

Siete decisiones del owner, tomadas el 2026-10-29. **Ninguna la tomó el agente.** Las siete quedan `OWNER_APPROVED` y **0 `PENDING`** en el packet. No se reabre ninguna de las trece decisiones cerradas con anterioridad.

| ID | DECISIÓN DEL OWNER | APLICADA EN |
|---|---|---|
| `D-01` | **`A`** — atestación 18+ pura en P0, sin verificación documental; no afirmar «no guardamos edad» hasta medir Producción | Contract `R2` §4.1 · `B1` §2.7 · `B2` §12 · aplicado en este registro §A.1 |
| `D-02` | **`A`** — `/legal/normas` canónica; `/normas-comunidad` deja de presentarse como vigente; no publicar el texto nuevo aún | Contract `R2` §8 · `B3` cabecera y §14 · §A.2 |
| `D-07` | **`B`** — retención por clases; **sin números** hasta revisión jurídica y mecanismo ejecutable | Contract `R2` §6 · `B2` §6 · `B5` · §A.3 |
| `D-LEG-01` | **`A`** + extensión mínima de `B` sólo si `D-07` lo exige; sin licencia promocional | Contract `R2` §5 · `B1` §5 · §A.4 |
| `D-LEG-02` | **`B`** — ley del domicilio del responsable, respetando derechos y tribunales obligatorios del usuario; **redacción bloqueada hasta `OI-01`** | Contract `R2` §7 · `B1` §16 (`BLOCKED_BY_OWNER_DATA`) · §A.5 |
| `D-LEG-03` | **`A`** — el usuario consulta documento, versión y fecha en ajustes; sin historial de textos completos en P0 | Contract `R2` §6.3 · `B2` §3 `C-12` · handoff `R2` `R-03` · §A.6 |
| `D-LEG-04` | **`C`** procedimiento + **`A`** resultado; `CONFIRMED_MINOR_GRACE_PERIOD = NONE` | Contract `R2` §9 · `B2` §12 · `B3` §3.5 · §A.7 + §C |
| `D-LEG-05` | **`B`** *(añadida 2026-10-29)* — confirma `owner` o `admin`; **nunca** quien abrió la revisión; cierre + borrado de datos personales, sin ventana; `legal_hold` prevalece sólo donde sea estrictamente necesario | §A.8 · `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md` |

---

## §A. Las siete, una por una

### §A.1 — `D-01 = A` · Edad: atestación pura

**LO QUE QUEDA DECIDIDO.**

1. El servicio es 18+. La edad se **atesta**, no se verifica.
2. **No hay verificación documental** en P0: ni documento, ni selfie, ni reconocimiento.
3. **No se puede afirmar «no guardamos tu edad»** hasta que Producción esté medido. La prohibición es de redacción: la frase es un hecho verificable y hoy no lo está.
4. Los documentos dicen lo que **sí** pueden decir: *«Chactivo no comprueba documentación; tu declaración es una atestación»*.

**CONSECUENCIA QUE NO SE PUEDE ELUDIR.** El sustrato de QA **conserva un dato de edad numérico**; Producción no tiene sustrato V2. Mientras la medición de Producción no exista, la fila de edad en la política queda:

```
BLOCKED_PENDING_PRODUCTION_MEASUREMENT
```

**No es `BLOCKED_BY_OWNER_DATA`**: el owner ya decidió. Lo que falta es una medición, y esa la hace Agent 2.

**TEXTO AFECTADO.** `B1` §2.7 conserva «declarar tu edad no es verificarla». `B2` §12.2 conserva «no comprobamos documentación». **Ninguna frase sobre qué se conserva exactamente.**

---

### §A.2 — `D-02 = A` · Ruta canónica de las normas

**LO QUE QUEDA DECIDIDO.**

```
CANONICAL_COMMUNITY_NORMS_ROUTE = /legal/normas
LEGACY_NORMS_ROUTE_CLASSIFICATION = REDIRECT_TO_CANONICAL
LEGACY_NORMS_TEXT_STATUS = NOT_IN_FORCE
```

1. `/legal/normas` es la **única** ruta autoritativa de `B3`.
2. `/normas-comunidad` se clasifica `REDIRECT_TO_CANONICAL`. **No se implementa el frontend desde este gate**: es trabajo de Agent 1 y necesita su propio paso.
3. El texto «Blindaje de comunidad Chactivo» versión `2026-04-12` **no es vigente** y **no puede presentarse como vigente**.
4. **No se publica el texto nuevo todavía.** La sustitución del texto y la redirección son dos operaciones distintas y ninguna ha ocurrido.

**CONSECUENCIA OPERATIVA.** Desde ahora hay una ruta declarada autoritativa que sirve un placeholder y una ruta legacy que sirve texto no vigente. **El estado intermedio es peor que antes de decidir**, porque la autoridad está declarada pero no cumplida. Debe cerrarse antes de publicar `B3`. Se registra como riesgo, no se mitiga desde aquí.

**CLASIFICACIÓN FORENSE CONSERVADA.** Intacta, en el contract `R2` §8 y en `B3` Anexo: **16 fragmentos → 5 `REUSABLE` · 6 `REWRITE` · 4 `REMOVE` · 1 `LEGAL_REVIEW_REQUIRED`**. La decisión de ruta **no altera** la clasificación del contenido.

> **Corrección registrada.** `R1` declaró «15 fragmentos: 4 / 6 / 4 / 1». La auditoría tenía 16 filas y 5 `REUSABLE`; el recuento correcto es **16 = 5 + 6 + 4 + 1**. Las clasificaciones individuales no cambiaron: sólo el total y el número de `REUSABLE`.

---

### §A.3 — `D-07 = B` · Retención por clases, sin números

**LO QUE QUEDA DECIDIDO.**

1. Los plazos se agrupan en **siete clases** (§D). No hay un plazo por categoría ni un plazo único.
2. **No se fija ningún número nuevo.** Ninguna clase recibe un plazo en este gate ni en los documentos.
3. `D-MOD-06` **permanece intacta**: 24 meses acciones/apelaciones/sanciones/membresías · 12 meses lecturas de contexto · `legal_hold` prevalente.
4. Un plazo sólo se publica cuando existan **las dos cosas**: revisión jurídica **y** mecanismo ejecutable. Con una sola, no se publica.

**REGLA DE PUBLICACIÓN (nueva, derivada de la decisión).**

> Ninguna tabla de retención se publica hasta que la clase tenga plazo aprobado **y** exista purga que lo ejecute. Publicar el plazo sin la purga es peor que no publicarlo: crea una expectativa que el sistema incumple de forma sistemática.

**ESTADO.** 17 categorías sin plazo · 2 clases con plazo (moderación) · `legal_hold` sin plazo porque es indefinido por naturaleza.

---

### §A.4 — `D-LEG-01 = A` (+ `B` mínimo condicional) · Licencia de contenido

**LO QUE QUEDA DECIDIDO.** Autorización **limitada a operar el servicio**:

| PERMITIDO | NO PERMITIDO |
|---|---|
| Alojar el contenido | Publicidad general |
| Procesarlo técnicamente | Promoción externa |
| Mostrarlo a los destinatarios autorizados | Sublicencia comercial amplia |
| Adaptarlo técnicamente | Apropiación innecesaria de derechos |
| Generar difuminado y derivados | Venta o cesión a terceros |
| Distribuirlo **dentro** del servicio | Uso en campañas |

**DURACIÓN.** Mientras sea necesario para operar el servicio **o** durante una retención válida definida por política.

**LA EXTENSIÓN `B` ES CONDICIONAL Y ACOTADA.** Sólo se activa si `D-07` fija plazos posteriores a la baja para contenido público. **No es una autorización abierta**: es el mínimo necesario para que conservar por plazo sea lícito en lugar de ser un problema. Si ninguna clase fija plazo posterior a la baja, la extensión **no se aplica**.

**TEXTO APLICADO EN `B1` §5.2–§5.3.** La lista de usos permitidos es cerrada y está escrita. La lista de prohibiciones también.

---

### §A.5 — `D-LEG-02 = B` · Ley y jurisdicción

**LO QUE QUEDA DECIDIDO.**

1. Ley del **domicilio del responsable**.
2. **Respetando** los derechos y los tribunales que la norma obligue a reconocer al usuario, incluida la posibilidad de acudir a los tribunales de su domicilio cuando proceda.
3. Nada de arbitraje como vía principal.
4. **LA REDACCIÓN FINAL PERMANECE BLOQUEADA HASTA `OI-01`.**

**ESTADO DEL APARTADO `B1` §16.**

```
BLOCKED_BY_OWNER_DATA (OI-01)
```

Hay una diferencia importante entre este bloqueo y los demás: **la política está decidida**, lo que falta es el dato del que depende la frase. No es una decisión pendiente; es una frase que no se puede escribir sin el domicilio.

---

### §A.6 — `D-LEG-03 = A` · Historial de aceptaciones visible

**LO QUE QUEDA DECIDIDO.** En ajustes, el usuario puede consultar, por cada documento:

| CAMPO | VISIBLE |
|---|---|
| `document_type` | Sí |
| `document_version` | Sí |
| `accepted_at` | Sí |

**LO QUE NO SE HACE EN P0.** Mostrar el texto histórico completo de cada versión aceptada. Se muestra **qué** aceptó, **en qué versión** y **cuándo** — no una biblioteca de versiones.

**LO QUE SIGUE SIENDO OBLIGATORIO EN BACKEND.** Conservar recibos y versiones conforme al handoff. La decisión reduce **la interfaz**, no la obligación de registro. Un recibo que no se conserva no se puede mostrar.

**CONSECUENCIA TÉCNICA.** Requiere una operación de lectura que **no existe** en el contrato. Se mantiene como `R-03` en el handoff `R2`, ahora **desbloqueado por decisión** y bloqueado sólo por implementación.

---

### §A.7 — `D-LEG-04 = C` + `A` · Menores

**LO QUE QUEDA DECIDIDO.** Ver el protocolo completo en §C.

```
SUSPECTED_MINOR            = preventive suspension + human review
CONFIRMED_MINOR            = account closure + personal-data deletion + strictly-required retention only
CONFIRMED_MINOR_GRACE_PERIOD = NONE
AUTOMATED_ACCOUNT_CLOSURE  = FORBIDDEN
CONTRADICTS_D-MOD-05       = NO
```

**COHERENCIA CON `D-MOD-05 = A`.** El clasificador automático sólo puede permitir, marcar para revisión o bloquear **antes** de publicar. `D-LEG-04 = C` pone el cierre de cuenta en manos de una **persona**, así que no le da al clasificador ninguna facultad nueva. Si el sistema cerrase cuentas por sí solo, contradiría `D-MOD-05`; no lo hace.

**LA AUSENCIA DE VENTANA ES LA PARTE FUERTE.** La baja ordinaria tiene 7 días para cancelar. Un menor confirmado **no** los tiene: no se puede tener los datos de un menor vivos 72 × 7 horas por cortesía procesal. Es la única excepción al modelo de baja, y es una excepción **en la dirección correcta** — reduce el tiempo de exposición, no lo alarga.

### §A.8 — `D-LEG-05 = B` · Quién confirma · *(añadida 2026-10-29, posterior a este gate)*

**LO QUE QUEDA DECIDIDO.** `D-LEG-04` fijó **qué** ocurre cuando se confirma un menor; `D-LEG-05` fija **quién** puede confirmarlo y con qué garantías. Es la pieza que faltaba, no una revisión de la anterior: `§A.7` y `§C` ya decían «sólo lo estrictamente obligatorio» y ya decían que la confirmación la decide una persona.

```
CONFIRMED_MINOR_CONFIRMATION_AUTHORITY = OWNER_OR_ADMIN
SEPARATION_OF_DUTIES                   = REQUIRED
REVIEW_OPENER_MAY_CONFIRM              = NO
SUPERVISOR_MAY_FINAL_CONFIRM           = NO     (investiga y escala: SÍ)
MODERATOR_MAY_FINAL_CONFIRM            = NO
SUPPORT_MAY_FINAL_CONFIRM              = NO
LEGAL_HOLD                             = PREVAILS_ONLY_WHERE_STRICTLY_REQUIRED
```

**COHERENCIA.** Nada de esto contradice lo ya aplicado: el escalón de `D-MOD-01 = B` ya nombraba a `admin` como delegado del `owner`; `D-MOD-05 = A` ya exigía una persona; `D-LEG-04` ya excluía la ventana. `D-LEG-05` **no reabre** ninguna de las tres.

**LO QUE ABRE, y que no es una decisión del owner.** `LEGAL_HOLD = PREVAILS_ONLY_WHERE_STRICTLY_REQUIRED` exige distinguir un hold **necesario** de uno **general**, y hoy `legal_holds` no tiene esa marca: `reason_code` es texto libre. Se registra como **`LC-05`** (`LEGAL_COUNSEL_ITEMS_PENDING` 4 → 5). Además, el efecto literal no es ejecutable con el sustrato actual — dos claves ajenas — y eso es `AMD-13`, trabajo de ingeniería. Registro completo: `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`.

---

## §B. Dimensión de los cambios por documento

| DOCUMENTO | CAMBIOS | NINGUNO |
|---|---|---|
| `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md` | **Nuevo.** Gobierna; sustituye a `R1` | — |
| `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2.md` | **Nuevo.** 22 requisitos (16 de `R1` + 6 nuevos) | — |
| `V2_TERMS_OF_USE_DRAFT_R1.md` | §1, §2, §5, §15, §16 | §3, §4, §6–§14, §17 |
| `V2_PRIVACY_POLICY_DRAFT_R1.md` | §1, §3 (`C-03`, `C-12`), §6, §7, §8, §12, §14 | §2, §4, §5, §9, §10, §11, §13 |
| `V2_COMMUNITY_NORMS_DRAFT_R1.md` | Cabecera, §3.5, §13, §14 | §1, §2, §4–§12 |
| `V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md` | §2.11, §9.5 | §1, §3–§8 |
| `V2_LEGAL_OWNER_DECISION_PACKET_R1.md` | §0, §1 (7 filas), §2, §4, §5, veredicto | — |

---

## §C. Protocolo de menores (aplicado)

**DISPARADOR.** Cualquier indicio de que una cuenta corresponde a una persona menor de 18 años: una denuncia, una declaración en el perfil o en una conversación, una revisión de moderación.

### `SUSPECTED_MINOR`

| PASO | QUÉ OCURRE |
|---|---|
| 1 | **Suspensión preventiva** de la cuenta. No es una sanción; es una medida cautelar. |
| 2 | **Revisión humana** por una persona con competencia. **En ningún caso automática.** |
| 3 | Si el indicio se descarta: restauración y, si procede, aviso a la persona. |
| 4 | Si el indicio se confirma: pasa a `CONFIRMED_MINOR`. |

**LO QUE NO HACE EL SISTEMA.** No cierra cuentas. No decide. No aplica el escalón de sanciones de `D-MOD-02`: un menor no es un usuario sancionado, es una cuenta que no debería existir.

### `CONFIRMED_MINOR`

| PASO | QUÉ OCURRE |
|---|---|
| 1 | **Cierre de la cuenta.** |
| 2 | **Eliminación de los datos personales**, incluida la foto original y su derivado. |
| 3 | **Sólo se conserva lo estrictamente obligatorio**, y se documenta qué y por qué. |
| 4 | **`CONFIRMED_MINOR_GRACE_PERIOD = NONE`**: no se aplica la ventana ordinaria de 7 días. |

**POR QUÉ SIN VENTANA.** La ventana existe para que un adulto que se equivoca pueda deshacerlo. Un menor confirmado no está en ese supuesto: la cuenta no debe existir y cada hora con los datos vivos es exposición. Mantener la ventana sería aplicar una cortesía diseñada para otro caso.

**INTERACCIÓN CON LA CONSERVACIÓN OBLIGATORIA.** Si existe obligación de conservar (por ejemplo, por un hecho que deba comunicarse), esa parte se conserva; el resto se elimina. La conservación no bloquea la eliminación de lo demás.

**INTERACCIÓN CON `R-09`.** Este protocolo **depende** de que el borrado real de la foto funcione. Mientras no funcione, «eliminación de datos personales» incluye una promesa que hoy el sustrato no cumple. Es un bloqueo técnico, no de política.

---

## §D. Las siete clases de retención (`D-07 = B`)

**Ninguna recibe plazo numérico en este gate.** Las que lo tienen es porque ya estaba aprobado en `D-MOD-06` y no se toca.

| CLASE | QUÉ AGRUPA | CATEGORÍAS | PLAZO |
|---|---|---|---|
| `R-CLASS-IDENTITY` | Cuenta, autenticación y constancias de aceptación | `C-01`, `C-12` | `PENDING` |
| `R-CLASS-CONTENT` | Perfil, foto y derivados, revelaciones, conversaciones, solicitudes, bloqueos, notificaciones, contenido OPIN activo | `C-02`, `C-03`, `C-04`, `C-05`, `C-06`, `C-07`, `C-08`, `C-09`, `C-13`, `C-16` | `PENDING` |
| `R-CLASS-TECHNICAL` | Avisos al navegador, disponibilidad, registros técnicos, almacenamiento del navegador | `C-14`, `C-15`, `C-20`, `C-21` | `PENDING` |
| `R-CLASS-SUPPORT` | Asistente y soporte | `C-19` | `PENDING` |
| `R-CLASS-MODERATION` | Denuncias, casos, medidas, reclamaciones, auditoría, accesos a contexto | `C-10`, `C-11` | **24 m** medidas/reclamaciones/sanciones/membresías · **12 m** lecturas de contexto — `D-MOD-06`, intacta |
| `R-CLASS-LEGAL_HOLD` | Transversal: lo sujeto a conservación obligatoria | cualquiera | **Indefinido mientras subsista**; prevalece sobre todas |
| `R-CLASS-ARCHIVE` | OPIN histórico | `C-17` | `PENDING` |

**CATEGORÍAS SIN CLASE, PORQUE NO EXISTEN.** `C-18` (Esencias), `C-22` (intenciones/Momentos). No se les asigna clase: asignar una clase a algo inexistente es inventar un tratamiento.

**REGLA DE PRECEDENCIA ENTRE CLASES.**

```
R-CLASS-LEGAL_HOLD  >  R-CLASS-MODERATION  >  cualquier otra clase
```

La conservación obligatoria nunca se ve limitada por un plazo de clase. La moderación nunca se ve recortada por una clase de contenido cuando el caso está abierto.

**LO QUE ESTE §D NO HACE.** No propone números. No sugiere «unos 12 meses» como punto de partida. Un borrador con un número plausible se convierte en un plazo publicado en cuanto alguien lo copia.

---

## §E. Lo que NO se rellena

### `BLOCKED_BY_OWNER_DATA`

| BLOQUE | DATO QUE FALTA | QUÉ QUEDA SIN REDACTAR |
|---|---|---|
| `B1` §1 — Quiénes somos | `OI-01` | Denominación, forma jurídica, domicilio, identificación fiscal |
| `B1` §16 — Ley aplicable | `OI-01` | La cláusula entera (decisión `B` tomada) |
| `B1` §18 — Contacto | `OI-03` | Canal publicable y monitoreado |
| `B2` §1 — Responsable del tratamiento | `OI-01` | Identificación completa |
| `B2` §4.3 — Proveedores | `OI-02` | Hosting, base de datos, storage, correo transaccional, avisos |
| `B2` §8.2 — Ejercicio de derechos | `OI-03` | Procedimiento y canal |
| `B2` §14 — Contacto | `OI-03` | Canal |
| `B3` §14 — Contacto | `OI-03` | Canal |

**NO SE INVENTA NINGUNO.** No se usa un correo de ejemplo, ni «pendiente de designación», ni un nombre genérico, ni un proveedor «habitual». Tres datos, ocho bloques.

### Bloqueos que no son del owner

| BLOQUE | TIPO | QUÉ FALTA |
|---|---|---|
| `B2` §12.3 / `C-01` | `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` | Medir qué conserva Producción antes de afirmar nada sobre la edad |
| `B2` §3 `C-03` | `BLOCKED_PENDING_IMPLEMENTATION` (`R-09`) | El borrado real de la foto |
| `B2` §6.5 | `BLOCKED_PENDING_IMPLEMENTATION` (`R-11`) | La purga por plazo |
| `B2` §8.4 | `BLOCKED_PENDING_IMPLEMENTATION` | No existe exportación de datos |
| `B3` §13 / ruta | `BLOCKED_PENDING_FRONTEND` | Que `/legal/normas` sirva el texto y `/normas-comunidad` redirija |

---

## §F. Lo que no cambió

| NO CAMBIÓ | POR QUÉ |
|---|---|
| Las 13 decisiones cerradas | El gate prohíbe reabrirlas |
| `D-MOD-06` (24 / 12 / legal_hold) | Explícitamente intacta |
| Cookies `ESSENTIAL_ONLY`, sin banner | Medido; no hay tratamiento que consentir |
| Los 5 campos del recibo | Cerrado en el contract `R1` §6.3 |
| Las 3 versiones + `ageRuleVersion` | Cerrado en `R1` §7 |
| Los 6 cuerpos y su precedencia | `R2` los conserva sin cambios |
| Las 14 frases prohibidas | `R2` las conserva y amplía con dos más |
| La clasificación forense del texto V1 | Conservada: 16 = 5/6/4/1 (corregido desde el 15 = 4/6/4/1 de `R1`) |
| `OPIN` y `ESENCIAS` ocultos | Estado del lanzamiento |
| El frontend fail-closed | Nada de este gate toca código |

---

## §G. Verificación

| COMPROBACIÓN | RESULTADO |
|---|---|
| `OWNER_DECISIONS_PENDING` | **0** |
| Decisiones marcadas `OWNER_APPROVED` | **7 de 7** de este gate · **+ `D-LEG-05 = B`** añadida el mismo 2026-10-29 (§A.8) = **8** |
| `OWNER_DATA_PENDING` | **3** — `OI-01`, `OI-02`, `OI-03` |
| Bloques `BLOCKED_BY_OWNER_DATA` | **8** en 4 documentos |
| Decisiones cerradas reabiertas | **0** |
| `D-MOD-06` alterada | **NO** |
| Plazos numéricos nuevos inventados | **0** |
| Proveedores inventados | **0** |
| `LEGAL_TEXT_PUBLISHED` | **NO** |
| `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION` | **YES** |
| `SQL_EXECUTED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |
| Código tocado | **0 archivos** |

---

## Veredicto

`V2_LEGAL_OWNER_DECISIONS_APPLIED_AND_BACKEND_HANDOFF_READY`

Las siete decisiones del owner están aplicadas en el packet, en el contract `R2`, en el handoff `R2` y en los cuatro drafts. **Cero decisiones pendientes.** Siguen faltando tres datos que sólo el owner tiene, y ocho bloques quedan marcados `BLOCKED_BY_OWNER_DATA` sin que se haya rellenado ninguno.

**Enmienda del 2026-10-29.** El owner añadió **`D-LEG-05 = B`**: confirmar un menor corresponde a `owner` o `admin`, nunca a quien abrió la revisión. Cierra la última pregunta de política del flujo de menores; lo que queda es el borrado real (`R-09`), dos claves ajenas que hoy impiden el efecto (`AMD-13`) y una lista jurídica (`LC-05`).

Lo que la aplicación deja **más claro que antes**, y conviene no perder: la retención se decidió por clases pero **sin números**, así que ningún documento puede publicarse con plazos hasta que haya una tabla aprobada y un mecanismo que la ejecute; y el protocolo de menores es el único punto del paquete donde el producto se compromete a borrar más rápido de lo ordinario, sobre una base que hoy —por `R-09`— todavía no sabe borrar.

**STOP. NO SQL. NO Production. NO deploy. NO publicar textos legales.**
