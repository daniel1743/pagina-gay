# V2 · CIERRE DE POLÍTICA DEL ADMIN P0

**Modo:** `PRODUCT_DECISION / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Cierra:** los tres huecos de política de `V2_ADMIN_PANEL_P0_REQUIREMENTS_R1.md` §9
**Actualiza:** `V2_ADMIN_PANEL_P0_REQUIREMENTS_R1.md`

> Cierre de política, no de ingeniería. No se diseña implementación, no se escribe SQL, no se modifica `capabilities.json`.

---

# 0 · Resumen

| | |
|---|---|
| Huecos de política planteados | **3** |
| Cerrados | **3** |
| Registros formales añadidos | **1** (`AUDIT_IS_CROSS_CUTTING_P0_DEPENDENCY`) |
| Requisitos afectados | **4** reescritos o ampliados · **6** nuevos |
| Requisitos del P0 tras el cierre | **62** |
| Decisiones del owner abiertas | **0** |

**Lectura en una línea:** el contexto de moderación se acota con una regla, no con un número; caduca al cerrar la denuncia y sólo se reabre por una de tres razones con capability propia; el break-glass queda definido en política —no en técnica— y no puede parecerse en nada a la autoridad que viene a sustituir; y la auditoría deja de ser un módulo para ser una condición de existencia.

---

# 1 · `OM-01` — Retirada de contenido público

## 1.1 Decisión

`OM-01 = P0`. La retirada de contenido público denunciado entra en **«Operación mínima estrictamente necesaria»**. **No se crea un módulo Chat independiente.**

## 1.2 Regla

> Si existe una capacidad o RPC **segura** para retirar contenido público violatorio, la operación forma parte del P0 administrativo.

## 1.3 Qué significa «segura»

La palabra hace trabajo real, no es un adjetivo. Una retirada es segura cuando:

- se resuelve en servidor, no en el navegador;
- deja rastro con actor, objeto y estado previo;
- exige confirmación explícita y es idempotente ante reintento;
- actúa sobre **contenido concreto**, no sobre conjuntos, patrones ni listas;
- no concede ninguna lectura adicional de la conversación o de la sala.

**Estado técnico honesto:** `admin_delete_public_message` y `admin_delete_public_messages` **existen ya** en Supabase. Existir no es estar certificada: mientras no lo estén, `OM-01` es P0 por política y está **bloqueada por certificación**, como todo lo demás.

## 1.4 Lo que no implica

`OM-01` **no** abre el historial de una sala, ni el de una persona, ni la conversación de la que se retira el mensaje. Retirar un mensaje concreto y poder leer su contexto son dos facultades distintas, con dos capacidades distintas (`CONTENT_REMOVE` y `MODERATION_CONTEXT`).

## 1.5 Requisito afectado

| ID | Cambio |
|---|---|
| `OM-01` | Deja de ser «interpretación» y pasa a ser decisión confirmada. Se añade la condición de capacidad segura y se explicita que no implica lectura |

---

# 2 · `RM-03` / `RM-04` — Contexto de moderación

## 2.1 Decisión

**No se fija un número universal de mensajes.** El criterio es un principio, no una constante:

`MINIMUM_NECESSARY_CONTEXT`

El sistema muestra **sólo el contexto estrictamente necesario para comprender la denuncia**.

## 2.2 Requisitos vinculantes

| # | Regla | Requisito |
|---|---|---|
| 1 | Acceso **únicamente desde una denuncia concreta** | `RM-03` |
| 2 | **Capability explícita**, nunca heredada de ser admin | `RM-05` |
| 3 | **Cada apertura registrada** | `RM-06` |
| 4 | **Sin buscador libre** de conversaciones privadas | `RM-07` |
| 5 | **Sin navegación por el historial** de la persona | `RM-07` |
| 6 | El contexto **sólo se amplía con acción explícita y motivo registrado** | `RM-10` *(nuevo)* |

La regla 6 es la que hace operable el principio: como no hay número, la respuesta por defecto es corta y **ampliar es un acto deliberado**, no un desplazamiento.

## 2.3 Caducidad

> Cuando la denuncia pasa a estado **cerrado o resuelto**, el acceso al contexto privado **caduca**.

Precisión que importa: **caduca el acceso, no el rastro.** El registro de que alguien lo leyó se conserva; lo que desaparece es la posibilidad de volver a mirar.

## 2.4 Excepción

Sólo se puede volver a abrir si concurren **las dos** condiciones:

1. Existe uno de estos tres supuestos: **apelación**, **investigación activa** o **revisión de seguridad**;
2. Una **capability específica** lo autoriza.

**No se asume acceso permanente por ser staff.** La excepción es una capability distinta —propuesta provisional: `MODERATION_CONTEXT_REOPEN`—, no un privilegio que se conserva.

**Quién la tiene:** derivado de `AUTH-2`, la concede la máxima autoridad y no se hereda de moderación. No es una decisión nueva: es la aplicación de una ya cerrada.

## 2.5 Requisitos afectados

| ID | Cambio |
|---|---|
| `RM-04` | Reescrito: `MINIMUM_NECESSARY_CONTEXT`, explícitamente **sin número universal** |
| `RM-07` | Ampliado: además de no listar ni buscar, **no navega por el historial de la persona** |
| `RM-10` | **Nuevo:** ampliar el contexto exige acción explícita y motivo registrado |
| `RM-11` | **Nuevo:** al pasar a cerrado o resuelto, el acceso caduca |
| `RM-12` | **Nuevo:** reapertura posterior sólo con uno de los tres supuestos **y** capability específica |

---

# 3 · `ST-10` — Break-glass

## 3.1 Decisión

El mecanismo de recuperación de la máxima autoridad se cierra **conceptualmente**. **No se diseña implementación técnica** en esta tarea.

## 3.2 Condiciones

| # | Condición | Requisito |
|---|---|---|
| 1 | **No** depende de email hardcodeado | `ST-10` |
| 2 | **No** depende de `display_name` ni de username | `ST-10` |
| 3 | **No** reactiva la autoridad Firebase legacy | `ST-10` |
| 4 | Usa **identidad Auth inmutable** (UUID) | `ST-10` |
| 5 | Es **excepcional** | `ST-12` |
| 6 | Queda **auditado** | `ST-11` |
| 7 | Es **revocable** | `ST-11` |
| 8 | Tiene **recuperación documentada** | `ST-11` |
| 9 | **No** se convierte en acceso administrativo cotidiano | `ST-12` |

## 3.3 Por qué las condiciones 1–3 son la misma condición

Las tres son formas distintas de la misma puerta: autorizar por algo que se puede copiar, cambiar o heredar. Un email se transfiere, un alias se elige y la autoridad Firebase legacy es literalmente lo que `D-10` viene a retirar. Si cualquiera de las tres sobrevive dentro del break-glass, **`D-10` no se ha ejecutado**: se ha movido la puerta de sitio.

## 3.4 Cómo se comprueba que sigue siendo excepcional

Un break-glass no se vigila con una intención, se vigila con su rastro. `ST-11` exige que cada uso quede auditado; `ST-12` exige que el uso repetido **sea tratado como incidente**, no como costumbre. Si el mecanismo se usa con normalidad, ha dejado de ser break-glass y se ha convertido en la autoridad cotidiana que `AUTH-2` prohíbe.

## 3.5 Estado y límite

**Política: cerrada.** **Diseño técnico: no iniciado, por instrucción expresa.**
`D-10` no cambia de orden: `ST-10` sigue siendo la condición del paso 4, antes de retirar la autoridad legacy.

---

# 4 · `AUDIT_IS_CROSS_CUTTING_P0_DEPENDENCY`

## 4.1 Registro formal

> Las acciones sensibles de **usuarios/sanciones**, **moderación/reportes**, **staff/permisos** y **soporte cuando corresponda** no se consideran P0 completas si no generan el rastro de auditoría apropiado.
>
> **Auditoría no es «el último módulo».**

## 4.2 Qué implica, en concreto

| Área | Acciones que no están completas sin rastro |
|---|---|
| Usuarios / sanciones | Sancionar, revocar, reiniciar límite |
| Reportes / moderación | Mover estado, sancionar desde la denuncia, **abrir y ampliar contexto**, reabrir tras cierre |
| Staff / permisos | Conceder, revocar, **usar break-glass**, intentos denegados |
| Soporte / tickets | Las siete acciones de la spec cerrada; lecturas sólo si exponen contexto |

## 4.3 Consecuencia operativa

Una acción puede estar **construida** y no estar **terminada**. La diferencia es el rastro. Por eso `AD` es condición de `US`, `RM` y `ST`, y por eso el criterio de salida no es «los módulos existen» sino «cada acto sensible tiene testigo».

**Precisión sobre soporte:** «cuando corresponda» no es una puerta abierta. La spec cerrada ya exige registro de las siete acciones; lo que queda fuera es la lectura de una cola, que no expone contenido de nadie.

## 4.4 Requisito añadido

| ID | Cambio |
|---|---|
| `X-08` | **Nuevo:** ninguna acción sensible se declara P0 completa sin rastro; la auditoría es dependencia transversal |

---

# 5 · Requisitos afectados

## 5.1 Reescritos o ampliados

| ID | Estado |
|---|---|
| `OM-01` | `CONFIRMED_P0` — parte de «Operación mínima», sin módulo Chat propio |
| `RM-04` | `CLOSED` — `MINIMUM_NECESSARY_CONTEXT`, sin número universal |
| `RM-07` | `AMPLIADO` — incluye no navegar por el historial de la persona |
| `ST-10` | `CLOSED_POLICY` — nueve condiciones, diseño técnico pendiente |

## 5.2 Nuevos

| ID | Estado |
|---|---|
| `RM-10` | `NEW` — ampliación explícita con motivo |
| `RM-11` | `NEW` — caducidad al cerrar o resolver |
| `RM-12` | `NEW` — reapertura excepcional con supuesto y capability |
| `ST-11` | `NEW` — break-glass auditado, revocable y documentado |
| `ST-12` | `NEW` — break-glass excepcional, no cotidiano |
| `X-08` | `NEW` — auditoría como dependencia transversal del P0 |

**Recuento:** 56 requisitos previos + 6 nuevos = **62**. Áreas: `ST` 12 · `US` 9 · `RM` 12 · `TK` 8 · `AD` 7 · `OM` 6 · `X` 8.

---

# 6 · Huecos restantes reales

Cerrados los tres de política, lo que queda **no es política**. Es sustrato, certificación y dos definiciones que este documento no puede dar solo.

| Hueco | Naturaleza | Qué bloquea |
|---|---|---|
| `staff_memberships` **no existe** | Sustrato | Todo el P0, sin excepción |
| Retirada de contenido sin certificar | Certificación | `OM-01` puede ser P0 por política y no ejecutarse |
| Retención del rastro de auditoría no definida | Política de datos | `OD-S2` fijó 12 meses para tickets; el rastro administrativo no tiene plazo |
| Notificación a la persona sancionada | Producto | No está decidido si una sanción avisa; no se asume |
| Break-glass sin diseño técnico | Ingeniería | `ST-10`…`ST-12` cerrados en política, no implementables todavía |
| `capabilities.json` sin enmendar | Contrato | El panel no opera aunque se construya |

**Lo que ya no es un hueco:** cuántos mensajes son «mínimo necesario» y si el acceso caduca. Ambos están decididos, y el primero lo está **como principio**, no como constante. Eso no es una carencia: es la decisión.

---

# 7 · ¿Queda alguna decisión del owner abierta?

**No. `OWNER_DECISIONS_REQUIRED = 0`.**

Las tres cuestiones que este documento cierra eran las únicas abiertas para el P0. Los puntos que quedan en §6 no son decisiones de producto pendientes: son dependencias de Agent 2, certificaciones, una retención que se decidirá cuando exista el rastro que retener, y una notificación que hoy no está prometida.

Una salvedad honesta sobre `RM-12`: **quién tiene la capability de reapertura** no se ha preguntado; se ha **derivado** de `AUTH-2` (la concede la máxima autoridad, no se hereda). Si esa lectura no es la deseada, es la única de este cierre que admitiría otra respuesta — y no bloquea nada hasta que exista backend.

---

# 8 · Veredicto

`V2_ADMIN_PANEL_P0_POLICY_CLOSED`

Los tres huecos de política quedan cerrados: `OM-01` confirmado como P0 sin módulo propio, `RM-03`/`RM-04` cerrados con `MINIMUM_NECESSARY_CONTEXT` más caducidad y excepción, y `ST-10` cerrado en política con nueve condiciones. Registrado `AUDIT_IS_CROSS_CUTTING_P0_DEPENDENCY`. 62 requisitos, 0 decisiones del owner abiertas, 6 huecos restantes que no son de producto.

Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy y sin tocar `capabilities.json`. Nada implementado, nada eliminado.
