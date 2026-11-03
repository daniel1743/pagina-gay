# V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1

**Gate:** `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1`
**Destinatario:** Daniel (owner)
**Estado:** `PENDING` — la decisión está abierta. **No se ha tomado por defecto.**
**Fecha:** 2026-10-29 · Contrato `2.0.0-design.2`

```
SUPPORT_OWNER_DECISIONS_PENDING = 1
CANAL_DE_SOPORTE_ACTIVADO       = NO
```

**Cómo leer esto.** Una sola decisión nueva. Todo lo demás que el encargo parecía abrir está cerrado, o no es del owner. La recomendación es mía y no vincula.

---

## §0 · Lo que este packet **no** pregunta, porque ya está cerrado

| Decisión | Estado | Dónde |
|---|---|---|
| Soporte informativo accesible antes de la elegibilidad | **`D-SUP-01` cerrada** | gate, §A.2 |
| No publicar `soporte@chatactivo.cl` hasta que el buzón exista y esté monitoreado | **`D-SUP-02` cerrada** | gate |
| 3 categorías + 4 subtemas + 3 urgencias; seguridad es urgencia, no categoría | Cerrada | aceptación `§1.2`, `OD-S* §6` |
| `spam` no es estado de usuario | Cerrada | staff spec `§4.4` |
| 19 eventos canónicos y «una acción = una notificación» | Cerrada | matriz de copy, aceptación `§2.4` |
| Crear un ticket **no** notifica | Cerrada | `AC-N-02` |
| Soporte aislado de moderación (`AUTH-3`) | Cerrada | staff spec `§0` |
| Retención de soporte | **`PENDING`, pero no es del owner aquí**: `R-CLASS-SUPPORT` espera revisión jurídica | Legal `R2 §6.1` |
| `OD-S3` adjuntos · `OD-S4` reapertura · `OD-S7` push · `OD-S8` recordatorio | **`NO_EN_P0`**, adoptadas | specs de implementación |

---

# `S-01` — ¿Hay canal para quien **no puede iniciar sesión**?

**QUESTION**

Un ticket exige sesión: el autor sale del token, y sin identidad no hay hilo que proteger ni autor a quien responder. Pero el usuario que **no puede entrar** —contraseña olvidada, correo perdido, cuenta bloqueada por un factor que no controla— es precisamente quien más necesita hablar con alguien, y hoy **no tiene ningún camino**:

- `/soporte` está detrás de `_app` y exige elegibilidad.
- No hay correo publicado (`D-SUP-02`).
- La recuperación de contraseña resuelve el caso normal; no el resto.

¿Se acepta ese hueco en P0 y se dice la verdad, o se abre un canal para quien no puede autenticarse?

**OPTIONS**

| | Opción | Qué implica |
|---|---|---|
| **A** | **Aceptar el hueco y decirlo.** El copy, en el punto donde la persona se atasca, dirige a recuperación de contraseña y a `/faq`; no promete un canal que no existe | Cero infraestructura nueva. Quien no puede entrar y no encaja en recuperación **no tiene a quién escribir**. Está en la UI, no escondido |
| **B** | **Formulario público con correo de contacto** | Recoge un correo de alguien que no puede autenticarse (PII de una identidad no verificada), exige buzón verificado y monitoreado (`D-SUP-02`), y abre un canal de respuesta **por correo** con su propia retención, su propio anti-abuso y su propia privacidad. Es un producto aparte |
| **C** | **Publicar el correo como respaldo ahora** | **Prohibido por `D-SUP-02`** mientras no haya buzón verificado y monitoreado. Además crea un canal sin autoría, sin estados y sin política de privacidad escrita |

**RECOMMENDATION** — **A**.

Tres razones.

La primera: **la opción B no es una pantalla, es un segundo canal.** Un formulario público obliga a decidir quién responde a un correo, con qué identidad se verifica a la persona, qué se conserva y por cuánto tiempo. Eso no es P0 de soporte; es otra revisión de producto y de privacidad.

La segunda: **una promesa sin buzón es peor que la ausencia.** `D-SUP-02` ya decidió que no se publica un correo hasta verificarlo. Publicarlo ahora, o recoger correos para un buzón que no existe, produce exactamente el fallo que esa decisión evita: alguien escribe, nadie contesta, y la persona concluye que el producto la ha ignorado.

La tercera: **el hueco se reduce a un caso concreto y se puede decir.** «Si no puedes entrar, usa recuperación de contraseña» cubre la mayoría; para el resto, la verdad es que hoy no hay canal. Decirlo cuesta menos que fingirlo.

**PRODUCT_IMPACT**

`A`: ninguna persona recibe la impresión de que puede escribir cuando no puede. El producto queda con una carencia declarada. La medición honesta de esa carencia (cuántas personas se atascan ahí) empezará a existir cuando haya analítica de incorporación.
`B`: cubre el caso por completo, a cambio de un canal nuevo que hay que atender, con una identidad no verificada al otro lado.
`C`: canal real con un solo correo, sin estados, sin autoría y sin política — y contradice una decisión cerrada.

**PRIVACY_IMPACT**

`A`: sin cambio. No se recoge ningún dato de quien no puede autenticarse.
`B`: se recoge un correo de alguien cuya identidad **no se ha verificado**. Es PII nueva, con retención no definida por la clase de soporte (que asume una cuenta), y fuera del hilo que el sistema sabe proteger.
`C`: el correo queda en una bandeja personal, fuera de toda política de retención y de toda auditoría.

**WHAT HAPPENS IF IT IS NOT DECIDED**

Nada se bloquea hoy: no hay canal que construir. Pero el copy de `/soporte` dirá una cosa u otra, y esa frase no se puede escribir a medias. Con `A`, se escribe la verdad; con `B`, no se escribe hasta que exista buzón.

```
OWNER_DECISION=PENDING
```

---

## §1 · Seguimiento, no decisión

`OD-S1` — «¿quién atiende el soporte y en qué horario?» — sigue abierta y **no es una decisión de este contrato**. No bloquea construir nada; **bloquea lanzar** con copy de disponibilidad. Mientras no haya cobertura real, no se escribe ningún horario, y el copy actual ya no lo menciona.

---

## Resumen

| ID | Pregunta | Recomendación | Coste si se elige la recomendación |
|---|---|---|---|
| `S-01` | ¿Canal para quien no puede iniciar sesión? | **A** — aceptar el hueco y declararlo | Un caso sin salida, dicho en voz alta |

```
OWNER_DECISIONS_PENDING = 1
OWNER_DECISIONS_TAKEN   = 0
```

**Lo que no bloquea:** todo el contrato de producto, los dos handoffs y la única tarea de frontend ejecutable hoy (`F-S-01`, la salida de ayuda en el gate de elegibilidad).

**STOP. NO SQL. NO Production. NO deploy.**
